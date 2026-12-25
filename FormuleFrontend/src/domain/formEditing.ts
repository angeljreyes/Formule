/**
 * Operaciones de edición de un formulario. Devuelven un formulario nuevo sin modificar el original,
 * con las preguntas en `order` y renumeradas 1..n. Si la operación no cambia nada (p. ej. el id no
 * existe), devuelven el mismo objeto recibido.
 */
import type { Comparison, Condition, Operator } from './conditions';
import type { ChoiceOption, ChoiceQuestion, Form, OptionId, Question, QuestionId } from './types';
import { isStringArray, sortByOrder } from './values';

/** Inserta la pregunta en la posición `index` (desde 0), limitada al rango válido. */
export function insertQuestion(form: Form, question: Question, index: number): Form {
  const questions = sortByOrder(form.questions);
  questions.splice(clampIndex(index, questions.length), 0, question);
  return withQuestions(form, questions);
}

/** Reemplaza la pregunta con el mismo id. Conserva su posición aunque `order` venga distinto. */
export function updateQuestion(form: Form, question: Question): Form {
  if (!findQuestion(form, question.id)) return form;
  return withQuestions(
    form,
    sortByOrder(form.questions).map((current) => (current.id === question.id ? question : current)),
  );
}

/**
 * Mueve la pregunta a la posición `toIndex` (desde 0), limitada al rango válido. No toca las
 * reglas: si alguna queda apuntando a una pregunta posterior, `validateFormDefinition` lo reporta.
 */
export function moveQuestion(form: Form, questionId: QuestionId, toIndex: number): Form {
  const questions = sortByOrder(form.questions);
  const from = questions.findIndex((question) => question.id === questionId);
  const question = questions[from];
  const to = clampIndex(toIndex, questions.length - 1);
  if (!question || from === to) return form;

  questions.splice(from, 1);
  questions.splice(to, 0, question);
  return withQuestions(form, questions);
}

/**
 * Elimina la pregunta y las condiciones que dependen de ella. Los grupos que quedan vacíos se
 * eliminan, y también la regla completa si se queda sin condiciones.
 */
export function removeQuestion(form: Form, questionId: QuestionId): Form {
  if (!findQuestion(form, questionId)) return form;
  const remaining = sortByOrder(form.questions).filter((question) => question.id !== questionId);
  return withQuestions(
    form,
    mapComparisons(remaining, (comparison) =>
      comparison.questionId === questionId ? undefined : comparison,
    ),
  );
}

/** Preguntas cuya regla depende directamente de la pregunta indicada, en `order`. */
export function dependentQuestions(form: Form, questionId: QuestionId): Question[] {
  return sortByOrder(form.questions).filter(
    ({ visibility }) => visibility && dependsOn(visibility.condition, questionId),
  );
}

/** Inserta la opción en la posición `index` (desde 0) y renumera las opciones 1..n. */
export function insertOption(
  form: Form,
  questionId: QuestionId,
  option: ChoiceOption,
  index: number,
): Form {
  const question = findQuestion(form, questionId);
  if (!question || !isChoiceQuestion(question)) return form;

  const options = sortByOrder(question.options);
  options.splice(clampIndex(index, options.length), 0, option);
  return updateQuestion(form, { ...question, options: renumber(options) });
}

/**
 * Elimina la opción y la quita de las condiciones que la usan. Una condición que se queda sin valor
 * se conserva incompleta, sin `value`, para que quien edita decida qué hacer con ella.
 */
export function removeOption(form: Form, questionId: QuestionId, optionId: OptionId): Form {
  const question = findQuestion(form, questionId);
  if (!question || !isChoiceQuestion(question)) return form;

  const options = sortByOrder(question.options).filter((option) => option.id !== optionId);
  if (options.length === question.options.length) return form;

  const updated = updateQuestion(form, { ...question, options: renumber(options) });
  return withQuestions(
    updated,
    mapComparisons(updated.questions, (comparison) =>
      comparison.questionId === questionId ? withoutOption(comparison, optionId) : comparison,
    ),
  );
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
  const question = findQuestion(form, questionId);
  if (!question || !isChoiceQuestion(question) || question.type === type) return form;

  const updated = updateQuestion(form, toChoiceType(question, type));
  const equivalents = EQUIVALENT_OPERATORS[type];
  return withQuestions(
    updated,
    mapComparisons(updated.questions, (comparison) =>
      comparison.questionId === questionId
        ? { ...comparison, operator: equivalents[comparison.operator] ?? comparison.operator }
        : comparison,
    ),
  );
}

/** Operadores equivalentes al pasar una pregunta al tipo indicado por la clave. */
const EQUIVALENT_OPERATORS: Record<ChoiceQuestion['type'], Partial<Record<Operator, Operator>>> = {
  multipleChoice: { equals: 'includes', notEquals: 'notIncludes', in: 'includesAny' },
  singleChoice: { includes: 'equals', notIncludes: 'notEquals', includesAny: 'in' },
};

function toChoiceType(question: ChoiceQuestion, type: ChoiceQuestion['type']): ChoiceQuestion {
  if (question.type === 'singleChoice') return { ...question, type: 'multipleChoice' };
  // Los límites de selecciones no existen en la selección única.
  const { minSelections: _min, maxSelections: _max, ...rest } = question;
  return { ...rest, type: type as 'singleChoice' };
}

function isChoiceQuestion(question: Question): question is ChoiceQuestion {
  return question.type === 'singleChoice' || question.type === 'multipleChoice';
}

function findQuestion(form: Form, questionId: QuestionId): Question | undefined {
  return form.questions.find((question) => question.id === questionId);
}

function clampIndex(index: number, max: number): number {
  return Math.max(0, Math.min(index, max));
}

/** Asigna `order` 1..n según la posición, conservando los elementos que ya lo tienen. */
function renumber<T extends { order: number }>(items: readonly T[]): T[] {
  return items.map((item, index) =>
    item.order === index + 1 ? item : { ...item, order: index + 1 },
  );
}

function withQuestions(form: Form, questions: readonly Question[]): Form {
  return { ...form, questions: renumber(questions) };
}

function dependsOn(condition: Condition, questionId: QuestionId): boolean {
  return condition.kind === 'group'
    ? condition.conditions.some((child) => dependsOn(child, questionId))
    : condition.questionId === questionId;
}

type ComparisonMapper = (comparison: Comparison) => Comparison | undefined;

/**
 * Aplica `map` a todas las comparaciones de las reglas. Devolver `undefined` elimina la comparación,
 * y con ella los grupos y reglas que se queden vacíos.
 */
function mapComparisons(questions: readonly Question[], map: ComparisonMapper): Question[] {
  return questions.map((question) => {
    if (!question.visibility) return question;
    const { visibility, ...rest } = question;
    const condition = mapCondition(visibility.condition, map);
    return condition ? { ...question, visibility: { ...visibility, condition } } : rest;
  });
}

function mapCondition(condition: Condition, map: ComparisonMapper): Condition | undefined {
  if (condition.kind === 'comparison') return map(condition);
  const conditions = condition.conditions
    .map((child) => mapCondition(child, map))
    .filter((child) => child !== undefined);
  return conditions.length > 0 ? { ...condition, conditions } : undefined;
}

/** Quita la opción del valor de la comparación. Si no queda ningún valor, elimina `value`. */
function withoutOption(comparison: Comparison, optionId: OptionId): Comparison {
  const { value, ...rest } = comparison;
  if (value === optionId) return rest;
  if (!isStringArray(value) || !value.includes(optionId)) return comparison;
  const remaining = value.filter((id) => id !== optionId);
  return remaining.length > 0 ? { ...rest, value: remaining } : rest;
}
