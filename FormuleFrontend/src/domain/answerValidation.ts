import type {
  AnswerValue,
  DateQuestion,
  MultipleChoiceQuestion,
  Question,
  QuestionId,
  ScaleQuestion,
  SingleChoiceQuestion,
  TextQuestion,
} from './types';
import { hasExpectedType, isEmptyValue, isOnStep, isValidIsoDate } from './values';

export type AnswerErrorCode =
  /** Pregunta requerida sin respuesta. */
  | 'required'
  /** El valor no tiene el tipo esperado para la pregunta. */
  | 'invalidType'
  /** Texto más corto que `minLength` (medido sin espacios al inicio y al final). */
  | 'tooShort'
  /** Texto más largo que `maxLength` (medido sin espacios al inicio y al final). */
  | 'tooLong'
  /** Opción que no pertenece a la pregunta. */
  | 'invalidOption'
  /** La misma opción seleccionada más de una vez. */
  | 'duplicateSelection'
  | 'tooFewSelections'
  | 'tooManySelections'
  /** Número fuera de `[min, max]` de la escala. */
  | 'outOfRange'
  /** Número que no cae en un paso de la escala (`min + k * step`). */
  | 'invalidStep'
  /** Fecha mal formada o inexistente en el calendario. */
  | 'invalidDate'
  /** Fecha fuera de `[minDate, maxDate]`. */
  | 'dateOutOfRange';

export interface AnswerError {
  questionId: QuestionId;
  code: AnswerErrorCode;
  /** Datos para construir el mensaje (p. ej. `{ minLength: 5 }`). */
  params?: Readonly<Record<string, string | number>>;
}

/**
 * Valida una respuesta según el tipo y la configuración de la pregunta.
 *
 * Una respuesta vacía (`undefined`, `null`, texto en blanco o lista vacía) solo produce
 * `required` si la pregunta es requerida; en preguntas opcionales es válida y no se
 * aplican el resto de validaciones. Un valor de tipo incorrecto produce solo `invalidType`.
 * No considera la visibilidad: eso lo decide `computeFormState`.
 */
export function validateAnswer(question: Question, value: unknown): AnswerError[] {
  const error = (code: AnswerErrorCode, params?: AnswerError['params']): AnswerError =>
    params ? { questionId: question.id, code, params } : { questionId: question.id, code };

  const whenEmpty = question.required ? [error('required')] : [];
  if (value === undefined || value === null) return whenEmpty;
  if (!hasExpectedType(question, value)) return [error('invalidType')];
  if (isEmptyValue(question, value as AnswerValue)) return whenEmpty;

  switch (question.type) {
    case 'text':
      return validateText(question, value as string, error);
    case 'singleChoice':
      return validateSingleChoice(question, value as string, error);
    case 'multipleChoice':
      return validateMultipleChoice(question, value as string[], error);
    case 'scale':
      return validateScale(question, value as number, error);
    case 'date':
      return validateDate(question, value as string, error);
  }
}

type ErrorFactory = (code: AnswerErrorCode, params?: AnswerError['params']) => AnswerError;

function validateText(question: TextQuestion, value: string, error: ErrorFactory) {
  const { minLength, maxLength } = question;
  const length = value.trim().length;
  const errors: AnswerError[] = [];
  if (minLength !== undefined && length < minLength) errors.push(error('tooShort', { minLength }));
  if (maxLength !== undefined && length > maxLength) errors.push(error('tooLong', { maxLength }));
  return errors;
}

function validateSingleChoice(question: SingleChoiceQuestion, value: string, error: ErrorFactory) {
  const exists = question.options.some((option) => option.id === value);
  return exists ? [] : [error('invalidOption', { optionId: value })];
}

function validateMultipleChoice(
  question: MultipleChoiceQuestion,
  value: string[],
  error: ErrorFactory,
) {
  const { minSelections, maxSelections } = question;
  const optionIds = new Set(question.options.map((option) => option.id));
  const seen = new Set<string>();
  const reportedDuplicates = new Set<string>();
  const errors: AnswerError[] = [];

  for (const optionId of value) {
    if (!optionIds.has(optionId)) errors.push(error('invalidOption', { optionId }));
    if (seen.has(optionId) && !reportedDuplicates.has(optionId)) {
      errors.push(error('duplicateSelection', { optionId }));
      reportedDuplicates.add(optionId);
    }
    seen.add(optionId);
  }

  if (minSelections !== undefined && value.length < minSelections) {
    errors.push(error('tooFewSelections', { minSelections }));
  }
  if (maxSelections !== undefined && value.length > maxSelections) {
    errors.push(error('tooManySelections', { maxSelections }));
  }
  return errors;
}

function validateScale(question: ScaleQuestion, value: number, error: ErrorFactory) {
  const { min, max, step } = question;
  if (value < min || value > max) return [error('outOfRange', { min, max })];
  if (!isOnStep(value, min, step)) return [error('invalidStep', { step })];
  return [];
}

function validateDate(question: DateQuestion, value: string, error: ErrorFactory) {
  const { minDate, maxDate } = question;
  if (!isValidIsoDate(value)) return [error('invalidDate')];

  const beforeMin = minDate !== undefined && value < minDate;
  const afterMax = maxDate !== undefined && value > maxDate;
  if (!beforeMin && !afterMax) return [];

  const params: Record<string, string> = {};
  if (minDate !== undefined) params.minDate = minDate;
  if (maxDate !== undefined) params.maxDate = maxDate;
  return [error('dateOutOfRange', params)];
}
