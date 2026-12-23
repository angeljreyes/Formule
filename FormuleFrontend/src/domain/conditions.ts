/**
 * Condiciones y reglas de visibilidad.
 *
 * Una condición es un árbol: las hojas comparan la respuesta de una pregunta previa
 * (`Comparison`) y los nodos internos combinan condiciones con AND/OR (`ConditionGroup`).
 */
import { isAnswered } from './answers';
import type { Answers, AnswerValue, Form, Question, QuestionId, QuestionType } from './types';
import { answerOf, isStringArray } from './values';

export type Operator =
  // Comunes a todos los tipos
  | 'isAnswered'
  | 'isNotAnswered'
  // Igualdad (text, singleChoice, scale, date)
  | 'equals'
  | 'notEquals'
  // text
  | 'contains'
  | 'notContains'
  // singleChoice
  | 'in'
  | 'notIn'
  // multipleChoice
  | 'includes'
  | 'notIncludes'
  | 'includesAny'
  | 'includesAll'
  // scale
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'lessThan'
  | 'lessThanOrEqual'
  // date
  | 'before'
  | 'after'
  | 'onOrBefore'
  | 'onOrAfter';

/** Operadores válidos según el tipo de la pregunta de origen de la comparación. */
export const OPERATORS_BY_TYPE = {
  text: ['isAnswered', 'isNotAnswered', 'equals', 'notEquals', 'contains', 'notContains'],
  singleChoice: ['isAnswered', 'isNotAnswered', 'equals', 'notEquals', 'in', 'notIn'],
  multipleChoice: [
    'isAnswered',
    'isNotAnswered',
    'includes',
    'notIncludes',
    'includesAny',
    'includesAll',
  ],
  scale: [
    'isAnswered',
    'isNotAnswered',
    'equals',
    'notEquals',
    'greaterThan',
    'greaterThanOrEqual',
    'lessThan',
    'lessThanOrEqual',
  ],
  date: ['isAnswered', 'isNotAnswered', 'equals', 'before', 'after', 'onOrBefore', 'onOrAfter'],
} as const satisfies Record<QuestionType, readonly Operator[]>;

/** Operadores de opciones que comparan contra una lista de ids en lugar de un solo id. */
export const LIST_OPERATORS: ReadonlySet<Operator> = new Set([
  'in',
  'notIn',
  'includesAny',
  'includesAll',
]);

/**
 * Valor contra el que se compara la respuesta. Su forma depende del operador y del tipo
 * de la pregunta de origen:
 * - `isAnswered` / `isNotAnswered`: sin valor.
 * - text: `string`.
 * - singleChoice: id de opción (`equals`, `notEquals`) o lista de ids (`in`, `notIn`).
 * - multipleChoice: id de opción (`includes`, `notIncludes`) o lista de ids (`includesAny`, `includesAll`).
 * - scale: `number`.
 * - date: `IsoDate`.
 */
export type ComparisonValue = string | number | readonly string[];

export interface Comparison {
  kind: 'comparison';
  /** Pregunta de origen cuya respuesta se evalúa. */
  questionId: QuestionId;
  operator: Operator;
  value?: ComparisonValue;
}

export interface ConditionGroup {
  kind: 'group';
  logic: 'and' | 'or';
  conditions: Condition[];
}

export type Condition = Comparison | ConditionGroup;

export interface VisibilityRule {
  /**
   * `show`: la pregunta está oculta salvo que la condición se cumpla.
   * `hide`: la pregunta está visible salvo que la condición se cumpla.
   */
  action: 'show' | 'hide';
  condition: Condition;
}

export interface ConditionContext {
  form: Form;
  answers: Answers;
  /**
   * Visibilidad ya calculada de las preguntas de origen. Una pregunta marcada como `false`
   * se trata como sin respuesta. Las preguntas ausentes del mapa se consideran visibles.
   */
  visibility?: Readonly<Partial<Record<QuestionId, boolean>>>;
}

/** Indica si el operador se puede usar con una pregunta de origen del tipo dado. */
export function supportsOperator(type: QuestionType, operator: Operator): boolean {
  return (OPERATORS_BY_TYPE[type] as readonly Operator[]).includes(operator);
}

/**
 * Evalúa una condición contra las respuestas actuales.
 *
 * Si la pregunta de origen no tiene respuesta, está oculta o no existe, solo
 * `isNotAnswered` se cumple; cualquier otro operador (incluidos los negativos) es falso.
 * Un operador incompatible con el tipo de la pregunta de origen también es falso.
 */
export function evaluateCondition(condition: Condition, context: ConditionContext): boolean {
  const { form, answers, visibility } = context;
  const questionsById = new Map<QuestionId, Question>();
  for (const question of form.questions) {
    if (!questionsById.has(question.id)) questionsById.set(question.id, question);
  }

  return evaluateConditionWith(condition, (questionId) => {
    if (visibility?.[questionId] === false) return undefined;
    const question = questionsById.get(questionId);
    return question && answeredSource(question, answerOf(answers, questionId));
  });
}

/** Pregunta de origen con una respuesta no vacía y del tipo esperado. */
export interface AnsweredSource {
  question: Question;
  value: AnswerValue;
}

/**
 * Resuelve la pregunta de origen de una comparación. Devuelve `undefined` cuando debe
 * tratarse como sin respuesta (sin respuesta, oculta, inexistente o no evaluable).
 */
export type SourceResolver = (questionId: QuestionId) => AnsweredSource | undefined;

export function answeredSource(question: Question, value: unknown): AnsweredSource | undefined {
  return isAnswered(question, value) ? { question, value } : undefined;
}

/**
 * Núcleo del motor: evalúa la condición delegando en `resolve` la obtención de la respuesta
 * de cada pregunta de origen. Uso interno (`evaluateCondition` y `evaluateVisibility`).
 */
export function evaluateConditionWith(condition: Condition, resolve: SourceResolver): boolean {
  if (condition.kind === 'group') {
    return condition.logic === 'and'
      ? condition.conditions.every((child) => evaluateConditionWith(child, resolve))
      : condition.conditions.some((child) => evaluateConditionWith(child, resolve));
  }

  const source = resolve(condition.questionId);
  if (condition.operator === 'isNotAnswered') return source === undefined;
  if (source === undefined) return false;
  if (condition.operator === 'isAnswered') return true;
  if (!supportsOperator(source.question.type, condition.operator)) return false;

  return compare(source, condition.operator, condition.value);
}

function normalizeText(text: string): string {
  return text.trim().toLocaleLowerCase();
}

function compare({ question, value }: AnsweredSource, operator: Operator, expected: unknown) {
  switch (question.type) {
    case 'text':
      return compareText(value as string, operator, expected);
    case 'singleChoice':
      return compareSingleChoice(value as string, operator, expected);
    case 'multipleChoice':
      return compareMultipleChoice(value as string[], operator, expected);
    case 'scale':
      return compareOrdered(value as number, operator, expected, 'number');
    case 'date':
      // Las fechas ISO `YYYY-MM-DD` se ordenan cronológicamente al compararlas como texto.
      return compareOrdered(value as string, operator, expected, 'string');
  }
}

function compareText(answer: string, operator: Operator, expected: unknown): boolean {
  if (typeof expected !== 'string') return false;
  const actual = normalizeText(answer);
  const target = normalizeText(expected);
  switch (operator) {
    case 'equals':
      return actual === target;
    case 'notEquals':
      return actual !== target;
    case 'contains':
      return actual.includes(target);
    case 'notContains':
      return !actual.includes(target);
    default:
      return false;
  }
}

function compareSingleChoice(answer: string, operator: Operator, expected: unknown): boolean {
  switch (operator) {
    case 'equals':
      return typeof expected === 'string' && answer === expected;
    case 'notEquals':
      return typeof expected === 'string' && answer !== expected;
    case 'in':
      return isStringArray(expected) && expected.includes(answer);
    case 'notIn':
      return isStringArray(expected) && !expected.includes(answer);
    default:
      return false;
  }
}

function compareMultipleChoice(answer: string[], operator: Operator, expected: unknown): boolean {
  switch (operator) {
    case 'includes':
      return typeof expected === 'string' && answer.includes(expected);
    case 'notIncludes':
      return typeof expected === 'string' && !answer.includes(expected);
    case 'includesAny':
      return isStringArray(expected) && expected.some((optionId) => answer.includes(optionId));
    case 'includesAll':
      return isStringArray(expected) && expected.every((optionId) => answer.includes(optionId));
    default:
      return false;
  }
}

function compareOrdered<T extends number | string>(
  answer: T,
  operator: Operator,
  expected: unknown,
  expectedType: 'number' | 'string',
): boolean {
  if (typeof expected !== expectedType) return false;
  const target = expected as T;
  switch (operator) {
    case 'equals':
      return answer === target;
    case 'notEquals':
      return answer !== target;
    case 'greaterThan':
    case 'after':
      return answer > target;
    case 'greaterThanOrEqual':
    case 'onOrAfter':
      return answer >= target;
    case 'lessThan':
    case 'before':
      return answer < target;
    case 'lessThanOrEqual':
    case 'onOrBefore':
      return answer <= target;
    default:
      return false;
  }
}
