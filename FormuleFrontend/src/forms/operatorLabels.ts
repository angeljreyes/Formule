/** Textos de las comparaciones del editor de reglas, redactados para leerse tras la pregunta. */
import type { Operator, QuestionType } from '@/domain';

const LABELS: Record<Operator, string> = {
  isAnswered: 'tiene respuesta',
  isNotAnswered: 'no tiene respuesta',
  equals: 'es',
  notEquals: 'no es',
  contains: 'contiene',
  notContains: 'no contiene',
  in: 'es alguna de',
  notIn: 'no es ninguna de',
  includes: 'incluye',
  notIncludes: 'no incluye',
  includesAny: 'incluye alguna de',
  includesAll: 'incluye todas',
  greaterThan: 'es mayor que',
  greaterThanOrEqual: 'es mayor o igual que',
  lessThan: 'es menor que',
  lessThanOrEqual: 'es menor o igual que',
  before: 'es antes del',
  after: 'es después del',
  onOrBefore: 'es hasta el',
  onOrAfter: 'es desde el',
};

/** Textos que cambian según el tipo de la pregunta de origen. */
const LABELS_BY_TYPE: Partial<Record<QuestionType, Partial<Record<Operator, string>>>> = {
  text: { equals: 'es exactamente', notEquals: 'no es exactamente' },
  scale: { equals: 'es igual a', notEquals: 'es distinto de' },
  date: { equals: 'es el' },
};

/** Texto del operador según el tipo de la pregunta de origen: "es", "contiene", "es mayor que". */
export function operatorLabel(type: QuestionType, operator: Operator): string {
  return LABELS_BY_TYPE[type]?.[operator] ?? LABELS[operator];
}
