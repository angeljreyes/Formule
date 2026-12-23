/**
 * Acceso a formularios y envío de respuestas. Por ahora guarda los formularios en local storage, los
 * combina con los de `sampleForms` y simula las demoras de la red; cuando exista el backend, estas
 * funciones pasarán a llamar a la API.
 */
import { createForm as createEmptyForm } from '@/domain';
import type { Form, FormId, FormStatus, Submission } from '@/domain';
import { uuidv7 } from '@/utils/uuid';
import { readAllForms, readForm, writeForm } from './formStorage';
import { sampleForms } from './sampleForms';

const FETCH_DELAY_MS = 350;
const SUBMIT_DELAY_MS = 700;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Devuelve el formulario con ese id, o `null` si no existe. */
export async function fetchForm(id: FormId): Promise<Form | null> {
  await delay(FETCH_DELAY_MS);
  const form = readForm(id) ?? sampleForms.find((candidate) => candidate.id === id);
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

function toSummary({ id, title, status }: Form, sample: boolean): FormSummary {
  return { id, title, status, sample };
}

/** Formularios propios, del más reciente al más antiguo, seguidos de los de ejemplo. */
export async function listForms(): Promise<FormSummary[]> {
  await delay(FETCH_DELAY_MS);
  // Los UUID v7 empiezan por la fecha de creación: ordenar por id es ordenar por antigüedad.
  const own = readAllForms().sort((a, b) => (a.id < b.id ? 1 : -1));
  return [
    ...own.map((form) => toSummary(form, false)),
    ...sampleForms.map((form) => toSummary(form, true)),
  ];
}

/** Crea y guarda un borrador vacío. Rechaza la promesa si no se puede guardar. */
export async function createForm(): Promise<Form> {
  const form = createEmptyForm(uuidv7);
  await saveForm(form);
  return form;
}

/** Como `fetchForm`, pero devuelve `null` para los formularios de ejemplo. */
export async function fetchEditableForm(id: FormId): Promise<Form | null> {
  await delay(FETCH_DELAY_MS);
  return readForm(id);
}

/**
 * Guarda el formulario. Escribe antes de ceder el control, para que el guardado alcance a completarse
 * al cerrar la página. Rechaza la promesa si no se puede guardar.
 */
export async function saveForm(form: Form): Promise<void> {
  writeForm(form);
}

/** Envía las respuestas de un formulario. Rechaza la promesa si el envío falla. */
export async function submitResponses(submission: Submission): Promise<void> {
  await delay(SUBMIT_DELAY_MS);
  console.info('[formService] Envío simulado', submission);
}
