/**
 * Utilidades internas del dominio para inspeccionar valores de respuesta.
 * No forman parte de la API pública (`index.ts` no las re-exporta).
 */
import type { Answers, AnswerValue, IsoDate, Question, QuestionId } from './types';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Tolerancia para comparar números de punto flotante en pasos de escala. */
const STEP_EPSILON = 1e-9;

/** Indica si `value` es una fecha de calendario real en formato `YYYY-MM-DD`. */
export function isValidIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;

  // El día 0 del mes siguiente es el último día del mes consultado.
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/** Indica si `value` cae en un paso de la escala (`min + k * step`, con `k` entero). */
export function isOnStep(value: number, min: number, step: number): boolean {
  const steps = (value - min) / step;
  return Math.abs(steps - Math.round(steps)) < STEP_EPSILON;
}

/** Indica si el valor tiene el tipo esperado por la pregunta, sin considerar si está vacío. */
export function hasExpectedType(question: Question, value: unknown): boolean {
  switch (question.type) {
    case 'text':
    case 'singleChoice':
    case 'date':
      return typeof value === 'string';
    case 'multipleChoice':
      return isStringArray(value);
    case 'scale':
      return typeof value === 'number' && Number.isFinite(value);
  }
}

/** Indica si un valor del tipo esperado está vacío (texto en blanco, cadena o lista vacía). */
export function isEmptyValue(question: Question, value: AnswerValue): boolean {
  switch (question.type) {
    case 'text':
      return typeof value === 'string' && value.trim() === '';
    case 'singleChoice':
    case 'date':
      return value === '';
    case 'multipleChoice':
      return Array.isArray(value) && value.length === 0;
    case 'scale':
      return false;
  }
}

/** Respuesta de una pregunta, ignorando propiedades heredadas del prototipo. */
export function answerOf(answers: Answers, questionId: QuestionId): unknown {
  return Object.hasOwn(answers, questionId) ? answers[questionId] : undefined;
}

/** Copia de las preguntas ordenadas por `order` (orden estable ante empates). */
export function sortByOrder<Q extends { order: number }>(questions: readonly Q[]): Q[] {
  return [...questions].sort((a, b) => a.order - b.order);
}
