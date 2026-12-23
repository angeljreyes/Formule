/**
 * Guarda un valor poco después de su último cambio. Si hay cambios pendientes, los guarda de
 * inmediato al ocultar o cerrar la página y al destruir el componente que lo usa.
 */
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
  void [source, save, delay];
  throw new Error('No implementado');
}
