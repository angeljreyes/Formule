import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef, type EffectScope } from 'vue';

import { useAutosave } from '@/composables/useAutosave';

const DELAY = 500;
let scope: EffectScope;

beforeEach(() => {
  vi.useFakeTimers();
  scope = effectScope();
});
afterEach(() => {
  scope.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function setup(save = vi.fn<(value: string) => Promise<void>>(async () => {})) {
  const source = shallowRef('inicial');
  const autosave = scope.run(() => useAutosave(source, save, DELAY))!;
  return { source, save, autosave };
}

describe('useAutosave', () => {
  it('no guarda el valor inicial', async () => {
    const { save, autosave } = setup();

    await vi.advanceTimersByTimeAsync(DELAY * 2);

    expect(save).not.toHaveBeenCalled();
    expect(autosave.status.value).toBe('saved');
  });

  it('guarda una sola vez cuando los cambios se detienen', async () => {
    const { source, save, autosave } = setup();

    source.value = 'a';
    await vi.advanceTimersByTimeAsync(DELAY - 1);
    source.value = 'ab';
    await vi.advanceTimersByTimeAsync(DELAY - 1);

    expect(save).not.toHaveBeenCalled();
    expect(autosave.status.value).toBe('saving');

    await vi.advanceTimersByTimeAsync(1);

    expect(save.mock.calls).toEqual([['ab']]);
    expect(autosave.status.value).toBe('saved');
  });

  it('flush guarda ya, incluso justo después del cambio, y no repite el guardado', async () => {
    const { source, save, autosave } = setup();

    source.value = 'a';
    const flushed = autosave.flush();

    expect(save.mock.calls).toEqual([['a']]);

    await flushed;
    await vi.advanceTimersByTimeAsync(DELAY * 2);

    expect(save).toHaveBeenCalledTimes(1);
    expect(autosave.status.value).toBe('saved');
  });

  it('flush sin cambios pendientes no guarda', async () => {
    const { save, autosave } = setup();

    await autosave.flush();

    expect(save).not.toHaveBeenCalled();
  });

  it('avisa si el guardado falla y flush lo reintenta', async () => {
    const save = vi.fn<(value: string) => Promise<void>>(async () => {});
    save.mockRejectedValueOnce(new Error('Sin espacio'));
    const { source, autosave } = setup(save);

    source.value = 'a';
    await vi.advanceTimersByTimeAsync(DELAY);

    expect(autosave.status.value).toBe('failed');

    await autosave.flush();

    expect(save.mock.calls).toEqual([['a'], ['a']]);
    expect(autosave.status.value).toBe('saved');
  });

  it('un guardado que termina tarde no oculta los cambios posteriores', async () => {
    let finish = () => {};
    const save = vi.fn<(value: string) => Promise<void>>(async () => {});
    save.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const { source, autosave } = setup(save);
    source.value = 'a';
    await vi.advanceTimersByTimeAsync(DELAY);

    source.value = 'ab';
    await nextTick();
    finish();
    await vi.advanceTimersByTimeAsync(1);

    expect(autosave.status.value).toBe('saving');
  });

  it('guarda al cerrar la página', () => {
    const { source, save } = setup();
    source.value = 'a';

    window.dispatchEvent(new Event('pagehide'));

    expect(save.mock.calls).toEqual([['a']]);
  });

  it('guarda al ocultar la página, pero no al volver a mostrarla', () => {
    const { source, save } = setup();
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    source.value = 'a';

    document.dispatchEvent(new Event('visibilitychange'));
    expect(save).not.toHaveBeenCalled();

    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(save.mock.calls).toEqual([['a']]);
  });

  it('al destruirse guarda lo pendiente y deja de escuchar', async () => {
    const { source, save } = setup();
    source.value = 'a';

    scope.stop();
    expect(save.mock.calls).toEqual([['a']]);

    source.value = 'b';
    window.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(DELAY * 2);
    expect(save).toHaveBeenCalledTimes(1);
  });
});
