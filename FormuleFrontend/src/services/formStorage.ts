/**
 * Formularios guardados en local storage, uno por clave. Solo lo usa `formService`, que es la
 * frontera que cambiará cuando exista la API.
 */
import type { Form, FormId } from '@/domain';

export const FORM_KEY_PREFIX = 'formule:form:';

/** Devuelve el formulario guardado, o `null` si no existe o sus datos están dañados. */
export function readForm(id: FormId): Form | null {
  void id;
  throw new Error('No implementado');
}

/** Todos los formularios guardados que se pueden leer, sin un orden definido. */
export function readAllForms(): Form[] {
  throw new Error('No implementado');
}

/** Guarda el formulario. Lanza si el navegador no lo permite (p. ej. sin espacio). */
export function writeForm(form: Form): void {
  void form;
  throw new Error('No implementado');
}
