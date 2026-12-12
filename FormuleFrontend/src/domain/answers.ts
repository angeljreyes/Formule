import type { AnswerValue, Question } from './types';
import { hasExpectedType, isEmptyValue } from './values';

/**
 * Indica si `value` cuenta como respuesta para la pregunta: debe tener el tipo de valor
 * esperado y no estar vacío (texto con solo espacios, lista vacía, número no finito o
 * cadena vacía cuentan como "sin respuesta").
 */
export function isAnswered(question: Question, value: unknown): value is AnswerValue {
  if (value === undefined || value === null) return false;
  return hasExpectedType(question, value) && !isEmptyValue(question, value as AnswerValue);
}
