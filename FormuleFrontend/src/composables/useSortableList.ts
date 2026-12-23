/**
 * Reordenamiento de una lista vertical arrastrando con ratón, lápiz o dedo. No modifica la lista: al
 * soltar avisa con `onMove`. Escape o la interrupción del gesto cancelan el arrastre.
 */
import { onScopeDispose, readonly, shallowRef } from 'vue';
import type { Ref } from 'vue';

export interface ItemBounds {
  top: number;
  height: number;
}

/**
 * Posición final del elemento `from` si se suelta con el puntero en `pointerY`: cuántos de los demás
 * elementos tienen su centro por encima del puntero.
 */
export function dropIndex(items: readonly ItemBounds[], from: number, pointerY: number): number {
  return items.filter(({ top, height }, index) => index !== from && top + height / 2 < pointerY)
    .length;
}

/** Franja junto a los bordes de la ventana donde el arrastre desplaza la página, en píxeles. */
const SCROLL_EDGE = 80;
/** Desplazamiento máximo por fotograma, con el puntero en el borde mismo. */
const MAX_SCROLL_STEP = 14;

export interface SortableList {
  /** Arrastre en curso: posición de origen y posición donde caería al soltar. */
  drag: Readonly<Ref<{ from: number; to: number } | undefined>>;
  /** Inicia el arrastre desde el `pointerdown` del asa del elemento `index`. */
  start(event: PointerEvent, index: number): void;
  /** Desplazamiento vertical en píxeles del elemento mientras dura el arrastre. */
  offsetOf(index: number): number;
}

export function useSortableList(options: {
  /** Elementos de la lista, en orden. */
  items: () => HTMLElement[];
  onMove: (from: number, to: number) => void;
}): SortableList {
  const drag = shallowRef<{ from: number; to: number }>();
  /**
   * Distancia recorrida por el puntero, incluido lo que se haya desplazado la página. No saca al
   * elemento de la lista: si lo hiciera, la página crecería y se desplazaría sin fin.
   */
  const distance = shallowRef(0);
  /** Interrumpe el arrastre en curso y libera sus eventos. */
  let stop: (() => void) | undefined;
  /** Posiciones al iniciar, en coordenadas de la página para que el desplazamiento no las altere. */
  let bounds: ItemBounds[] = [];

  function start(event: PointerEvent, index: number): void {
    if (event.button !== 0 || drag.value) return;

    bounds = options.items().map((element) => {
      const { top, height } = element.getBoundingClientRect();
      return { top: top + window.scrollY, height };
    });
    const { pointerId } = event;
    const startY = event.clientY + window.scrollY;
    const own = bounds[index];
    const first = bounds[0];
    const last = bounds.at(-1);
    if (!own || !first || !last) return;
    const minDistance = first.top - own.top;
    const maxDistance = last.top + last.height - (own.top + own.height);
    let clientY = event.clientY;
    let frame = 0;
    /** Sin mover el puntero, tomar un asa cercana al borde no debe desplazar la página. */
    let moved = false;

    drag.value = { from: index, to: index };
    distance.value = 0;

    function update(): void {
      const pointerY = clientY + window.scrollY;
      distance.value = Math.max(minDistance, Math.min(pointerY - startY, maxDistance));
      const to = dropIndex(bounds, index, pointerY);
      if (drag.value?.to !== to) drag.value = { from: index, to };
    }

    function autoScroll(): void {
      const step = moved ? scrollStep(clientY) : 0;
      if (step !== 0) window.scrollBy({ top: step, behavior: 'instant' });
      frame = requestAnimationFrame(autoScroll);
    }

    function onPointerMove(move: PointerEvent): void {
      if (move.pointerId !== pointerId) return;
      clientY = move.clientY;
      moved = true;
      update();
    }

    function onPointerUp(up: PointerEvent): void {
      if (up.pointerId !== pointerId) return;
      const to = drag.value?.to ?? index;
      stop?.();
      if (to !== index) options.onMove(index, to);
    }

    function onPointerCancel(cancel: PointerEvent): void {
      if (cancel.pointerId === pointerId) stop?.();
    }

    function onKeydown(key: KeyboardEvent): void {
      if (key.key === 'Escape') stop?.();
    }

    stop = () => {
      stop = undefined;
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('keydown', onKeydown);
      window.removeEventListener('scroll', update);
      drag.value = undefined;
      distance.value = 0;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('scroll', update);
    frame = requestAnimationFrame(autoScroll);
  }

  function offsetOf(index: number): number {
    if (!drag.value) return 0;
    const { from, to } = drag.value;
    if (index === from) return distance.value;

    const height = bounds[from]?.height ?? 0;
    if (index > from && index <= to) return -height;
    if (index < from && index >= to) return height;
    return 0;
  }

  onScopeDispose(() => stop?.());

  return { drag: readonly(drag), start, offsetOf };
}

/** Píxeles que debe desplazarse la página según lo cerca que esté el puntero de un borde. */
function scrollStep(clientY: number): number {
  const intoTop = SCROLL_EDGE - clientY;
  const intoBottom = clientY - (window.innerHeight - SCROLL_EDGE);
  const depth = Math.min(Math.max(intoTop, intoBottom, 0) / SCROLL_EDGE, 1);
  return Math.round(depth * MAX_SCROLL_STEP) * (intoTop > 0 ? -1 : 1);
}
