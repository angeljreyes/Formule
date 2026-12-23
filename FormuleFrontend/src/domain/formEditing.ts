/**
 * Operaciones de edición de un formulario. Devuelven un formulario nuevo sin modificar el original,
 * con las preguntas en `order` y renumeradas 1..n. Si la operación no cambia nada (p. ej. el id no
 * existe), devuelven el mismo objeto recibido.
 */
import type { ChoiceOption, ChoiceQuestion, Form, OptionId, Question, QuestionId } from './types';

/** Inserta la pregunta en la posición `index` (desde 0), limitada al rango válido. */
export function insertQuestion(form: Form, question: Question, index: number): Form {
  void [form, question, index];
  throw new Error('No implementado');
}

/** Reemplaza la pregunta con el mismo id. Conserva su posición aunque `order` venga distinto. */
export function updateQuestion(form: Form, question: Question): Form {
  void [form, question];
  throw new Error('No implementado');
}

/**
 * Mueve la pregunta a la posición `toIndex` (desde 0), limitada al rango válido. No toca las
 * reglas: si alguna queda apuntando a una pregunta posterior, `validateFormDefinition` lo reporta.
 */
export function moveQuestion(form: Form, questionId: QuestionId, toIndex: number): Form {
  void [form, questionId, toIndex];
  throw new Error('No implementado');
}

/**
 * Elimina la pregunta y las condiciones que dependen de ella. Los grupos que quedan vacíos se
 * eliminan, y también la regla completa si se queda sin condiciones.
 */
export function removeQuestion(form: Form, questionId: QuestionId): Form {
  void [form, questionId];
  throw new Error('No implementado');
}

/** Preguntas cuya regla depende directamente de la pregunta indicada, en `order`. */
export function dependentQuestions(form: Form, questionId: QuestionId): Question[] {
  void [form, questionId];
  throw new Error('No implementado');
}

/** Inserta la opción en la posición `index` (desde 0) y renumera las opciones 1..n. */
export function insertOption(
  form: Form,
  questionId: QuestionId,
  option: ChoiceOption,
  index: number,
): Form {
  void [form, questionId, option, index];
  throw new Error('No implementado');
}

/**
 * Elimina la opción y la quita de las condiciones que la usan. Una condición que se queda sin valor
 * se conserva incompleta, sin `value`, para que quien edita decida qué hacer con ella.
 */
export function removeOption(form: Form, questionId: QuestionId, optionId: OptionId): Form {
  void [form, questionId, optionId];
  throw new Error('No implementado');
}

/**
 * Cambia entre selección única y múltiple conservando enunciado, opciones e ids. Traduce los
 * operadores equivalentes de las reglas que dependen de la pregunta (`equals`/`includes`,
 * `notEquals`/`notIncludes`, `in`/`includesAny`) y deja intactos los que no tienen equivalente.
 */
export function convertChoiceQuestion(
  form: Form,
  questionId: QuestionId,
  type: ChoiceQuestion['type'],
): Form {
  void [form, questionId, type];
  throw new Error('No implementado');
}
