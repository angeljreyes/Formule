/**
 * Guarda un valor poco después de su último cambio. Si hay cambios pendientes, los guarda de
 * inmediato al ocultar o cerrar la página y al destruir el componente que lo usa.
 */
import { onScopeDispose, readonly, shallowRef, watch } from 'vue';
import type { Ref } from 'vue';

export type SaveStatus = 'saved' | 'saving' | 'failed';

export interface Autosave {
  /** `saving` incluye la espera previa: hay cambios que todavía no están guardados. */
  status: Readonly<Ref<SaveStatus>>;
  /** Guarda ya los cambios pendientes o reintenta un guardado fallido. */
  flush(): Promise<void>;
}

export function useAutosave<T>(
  source: Readonly<Ref<T>>,
  save: (value: T) => Promise<void>,
  delay = 500,
): Autosave {
  const status = shallowRef<SaveStatus>('saved');
  /** Último valor entregado a `save`, haya terminado o no. */
  let requested = source.value;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function flush(): Promise<void> {
    clearTimeout(timer);
    const value = source.value;
    if (value === requested && status.value !== 'failed') return;

    requested = value;
    status.value = 'saving';
    let result: SaveStatus = 'saved';
    try {
      await save(value);
    } catch {
      result = 'failed';
    }
    // Si mientras tanto hubo otro cambio, el estado lo decidirá el guardado de ese cambio.
    if (source.value === value) status.value = result;
  }

  // Síncrono, para que `status` nunca diga «guardado» con un cambio ya hecho.
  watch(
    source,
    () => {
      status.value = 'saving';
      clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    { flush: 'sync' },
  );

  function onVisibilityChange(): void {
    if (document.visibilityState === 'hidden') void flush();
  }
  const onPageHide = () => void flush();
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);

  onScopeDispose(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', onPageHide);
    void flush();
  });

  return { status: readonly(status), flush };
}
