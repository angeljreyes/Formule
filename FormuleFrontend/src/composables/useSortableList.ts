/**
 * Reordenamiento de una lista vertical arrastrando con ratón, lápiz o dedo. No modifica la lista: al
 * soltar avisa con `onMove`. Escape o la interrupción del gesto cancelan el arrastre.
 */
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
  void [items, from, pointerY];
  throw new Error('No implementado');
}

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
  void options;
  throw new Error('No implementado');
}
