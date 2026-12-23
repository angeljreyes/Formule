/**
 * Acceso a formularios y envío de respuestas. Por ahora simula la red con los formularios de
 * `sampleForms`; cuando exista el backend, estas funciones pasarán a llamar a la API.
 */
import type { Form, FormId, FormStatus, Submission } from '@/domain';
import { sampleForms } from './sampleForms';

const FETCH_DELAY_MS = 350;
const SUBMIT_DELAY_MS = 700;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Devuelve el formulario con ese id, o `null` si no existe. */
export async function fetchForm(id: FormId): Promise<Form | null> {
  await delay(FETCH_DELAY_MS);
  const form = sampleForms.find((candidate) => candidate.id === id);
  // Copia para que quien llama no comparta referencias con los datos de prueba.
  return form ? structuredClone(form) : null;
}

export interface FormSummary {
  id: FormId;
  title: string;
  status: FormStatus;
  /** Formulario de ejemplo incluido en el código: se puede responder, pero no editar. */
  sample: boolean;
}

/** Formularios propios, del más reciente al más antiguo, seguidos de los de ejemplo. */
export async function listForms(): Promise<FormSummary[]> {
  throw new Error('No implementado');
}

/** Crea y guarda un borrador vacío. Rechaza la promesa si no se puede guardar. */
export async function createForm(): Promise<Form> {
  throw new Error('No implementado');
}

/** Como `fetchForm`, pero devuelve `null` para los formularios de ejemplo. */
export async function fetchEditableForm(id: FormId): Promise<Form | null> {
  void id;
  throw new Error('No implementado');
}

/**
 * Guarda el formulario. Escribe antes de ceder el control, para que el guardado alcance a completarse
 * al cerrar la página. Rechaza la promesa si no se puede guardar.
 */
export async function saveForm(form: Form): Promise<void> {
  void form;
  throw new Error('No implementado');
}

/** Envía las respuestas de un formulario. Rechaza la promesa si el envío falla. */
export async function submitResponses(submission: Submission): Promise<void> {
  await delay(SUBMIT_DELAY_MS);
  console.info('[formService] Envío simulado', submission);
}
