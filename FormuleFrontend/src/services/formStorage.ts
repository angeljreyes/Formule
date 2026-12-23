/**
 * Formularios guardados en local storage, uno por clave. Solo lo usa `formService`, que es la
 * frontera que cambiará cuando exista la API.
 */
import type { Form, FormId } from '@/domain';

export const FORM_KEY_PREFIX = 'formule:form:';

/** Devuelve el formulario guardado, o `null` si no existe o sus datos están dañados. */
export function readForm(id: FormId): Form | null {
  return parseForm(localStorage.getItem(FORM_KEY_PREFIX + id), id);
}

/** Todos los formularios guardados que se pueden leer, sin un orden definido. */
export function readAllForms(): Form[] {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(FORM_KEY_PREFIX))
    .map((key) => readForm(key.slice(FORM_KEY_PREFIX.length)))
    .filter((form) => form !== null);
}

/** Guarda el formulario. Lanza si el navegador no lo permite (p. ej. sin espacio). */
export function writeForm(form: Form): void {
  localStorage.setItem(FORM_KEY_PREFIX + form.id, JSON.stringify(form));
}

/** Comprueba solo la estructura básica: un borrador guardado puede tener errores de definición. */
function parseForm(raw: string | null, id: FormId): Form | null {
  if (raw === null) return null;
  try {
    const data = JSON.parse(raw) as Partial<Form> | null;
    const valid =
      data?.id === id &&
      typeof data.title === 'string' &&
      typeof data.status === 'string' &&
      Array.isArray(data.questions);
    return valid ? (data as Form) : null;
  } catch {
    return null;
  }
}
