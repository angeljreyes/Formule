/**
 * Acceso a formularios y envío de respuestas. Por ahora simula la red con los formularios de
 * `sampleForms`; cuando exista el backend, estas funciones pasarán a llamar a la API.
 */
import type { Form, FormId, Submission } from '@/domain';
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

/** Envía las respuestas de un formulario. Rechaza la promesa si el envío falla. */
export async function submitResponses(submission: Submission): Promise<void> {
  await delay(SUBMIT_DELAY_MS);
  console.info('[formService] Envío simulado', submission);
}
