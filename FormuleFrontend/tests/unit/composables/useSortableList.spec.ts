import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, type EffectScope } from 'vue';

import { dropIndex, useSortableList } from '@/composables/useSortableList';

/** Tres elementos contiguos de 100 px: 200–300, 300–400 y 400–500 (centros en 250, 350 y 450). */
const ITEMS = [200, 300, 400].map((top) => ({ top, height: 100 }));

describe('dropIndex', () => {
  it.each([
    [0, 210, 0],
    [0, 349, 0],
    [0, 351, 1],
    [0, 900, 2],
    [2, 351, 2],
    [2, 349, 1],
    [2, 0, 0],
    [1, 350, 1],
  ])('el elemento %i soltado en y=%i queda en la posición %i', (from, pointerY, expected) => {
    expect(dropIndex(ITEMS, from, pointerY)).toBe(expected);
  });

  it('considera el alto de cada elemento', () => {
    const items = [
      { top: 0, height: 40 },
      { top: 40, height: 400 },
    ];

    expect(dropIndex(items, 0, 200)).toBe(0);
    expect(dropIndex(items, 0, 260)).toBe(1);
  });
});

describe('useSortableList', () => {
  let scope: EffectScope;
  beforeEach(() => (scope = effectScope()));
  afterEach(() => scope.stop());

  function pointer(type: string, clientY: number, init: PointerEventInit = {}): PointerEvent {
    return new PointerEvent(type, {
      clientY,
      pointerId: 1,
      button: 0,
      isPrimary: true,
      bubbles: true,
      cancelable: true,
      ...init,
    });
  }

  function setup() {
    const elements = ITEMS.map(({ top, height }) => {
      const element = document.createElement('li');
      element.getBoundingClientRect = () => new DOMRect(0, top, 300, height);
      return element;
    });
    const onMove = vi.fn<(from: number, to: number) => void>();
    const list = scope.run(() => useSortableList({ items: () => elements, onMove }))!;
    return { list, onMove };
  }

  it('al soltar avisa de la posición inicial y la final', () => {
    const { list, onMove } = setup();

    list.start(pointer('pointerdown', 210), 0);
    window.dispatchEvent(pointer('pointermove', 460));
    expect(list.drag.value).toEqual({ from: 0, to: 2 });
    expect(onMove).not.toHaveBeenCalled();

    window.dispatchEvent(pointer('pointerup', 460));
    expect(onMove.mock.calls).toEqual([[0, 2]]);
    expect(list.drag.value).toBeUndefined();
  });

  it('el elemento sigue al puntero y los demás le hacen espacio', () => {
    const { list } = setup();

    list.start(pointer('pointerdown', 210), 0);
    window.dispatchEvent(pointer('pointermove', 360));

    expect([0, 1, 2].map((index) => list.offsetOf(index))).toEqual([150, -100, 0]);

    window.dispatchEvent(pointer('pointerup', 360));

    expect([0, 1, 2].map((index) => list.offsetOf(index))).toEqual([0, 0, 0]);
  });

  it('el elemento no sale de los límites de la lista', () => {
    const { list } = setup();

    list.start(pointer('pointerdown', 310), 1);
    window.dispatchEvent(pointer('pointermove', 700));
    expect(list.offsetOf(1)).toBe(100);

    window.dispatchEvent(pointer('pointermove', 100));
    expect(list.offsetOf(1)).toBe(-100);
  });

  it('no avisa si queda en el mismo lugar', () => {
    const { list, onMove } = setup();

    list.start(pointer('pointerdown', 210), 0);
    window.dispatchEvent(pointer('pointermove', 240));
    window.dispatchEvent(pointer('pointerup', 240));

    expect(onMove).not.toHaveBeenCalled();
  });

  it.each([
    ['Escape', () => new KeyboardEvent('keydown', { key: 'Escape' })],
    ['la interrupción del gesto', () => pointer('pointercancel', 460)],
  ])('%s cancela el arrastre', (_name, cancelEvent) => {
    const { list, onMove } = setup();
    list.start(pointer('pointerdown', 210), 0);
    window.dispatchEvent(pointer('pointermove', 460));

    window.dispatchEvent(cancelEvent());
    window.dispatchEvent(pointer('pointerup', 460));

    expect(onMove).not.toHaveBeenCalled();
    expect(list.drag.value).toBeUndefined();
  });

  it('ignora los botones secundarios del ratón', () => {
    const { list } = setup();

    list.start(pointer('pointerdown', 210, { button: 2 }), 0);

    expect(list.drag.value).toBeUndefined();
  });

  it('ignora otros punteros durante el arrastre', () => {
    const { list, onMove } = setup();
    list.start(pointer('pointerdown', 210), 0);

    window.dispatchEvent(pointer('pointermove', 460, { pointerId: 2 }));
    window.dispatchEvent(pointer('pointerup', 460, { pointerId: 2 }));

    expect(list.drag.value).toEqual({ from: 0, to: 0 });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('deja de escuchar al destruirse', () => {
    const { list, onMove } = setup();
    list.start(pointer('pointerdown', 210), 0);

    scope.stop();
    window.dispatchEvent(pointer('pointermove', 460));
    window.dispatchEvent(pointer('pointerup', 460));

    expect(onMove).not.toHaveBeenCalled();
  });
});
