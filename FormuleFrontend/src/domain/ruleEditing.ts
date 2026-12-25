/**
 * Edición de reglas de visibilidad sin grupos anidados: una acción, una lógica y una lista de
 * comparaciones. Es la forma que maneja el editor; el modelo guarda siempre un `VisibilityRule`.
 */
import {
  LIST_OPERATORS,
  type Comparison,
  type ComparisonValue,
  type ConditionGroup,
  type Operator,
  type VisibilityRule,
} from './conditions';
import type { Question } from './types';

export interface FlatRule {
  action: VisibilityRule['action'];
  logic: ConditionGroup['logic'];
  comparisons: Comparison[];
}

/** Vista plana de la regla, o `undefined` si tiene grupos anidados y no se puede aplanar. */
export function toFlatRule(rule: VisibilityRule): FlatRule | undefined {
  const { action, condition } = rule;
  if (condition.kind === 'comparison') return { action, logic: 'and', comparisons: [condition] };

  const comparisons = condition.conditions.filter((child) => child.kind === 'comparison');
  if (comparisons.length !== condition.conditions.length) return undefined;
  return { action, logic: condition.logic, comparisons };
}

/** Regla del modelo, siempre con un grupo como raíz. Sin comparaciones no hay regla. */
export function fromFlatRule(flat: FlatRule): VisibilityRule | undefined {
  const { action, logic, comparisons } = flat;
  if (comparisons.length === 0) return undefined;
  return { action, condition: { kind: 'group', logic, conditions: comparisons } };
}

/** Indica qué valor necesita el operador: ninguno, uno solo o una lista de ids de opción. */
export function operatorArity(operator: Operator): 'none' | 'single' | 'list' {
  if (operator === 'isAnswered' || operator === 'isNotAnswered') return 'none';
  return LIST_OPERATORS.has(operator) ? 'list' : 'single';
}

/** Comparación inicial para una pregunta de origen: igualdad (o inclusión), todavía sin valor. */
export function createComparison(source: Question): Comparison {
  return {
    kind: 'comparison',
    questionId: source.id,
    operator: source.type === 'multipleChoice' ? 'includes' : 'equals',
  };
}

/** Cambia el operador y conserva el valor cuando se puede adaptar al nuevo operador. */
export function changeOperator(comparison: Comparison, operator: Operator): Comparison {
  const { value, ...rest } = comparison;
  const adapted = adaptValue(value, operatorArity(operator));
  return adapted === undefined ? { ...rest, operator } : { ...rest, operator, value: adapted };
}

function adaptValue(
  value: ComparisonValue | undefined,
  arity: ReturnType<typeof operatorArity>,
): ComparisonValue | undefined {
  if (value === undefined || arity === 'none') return undefined;
  const isList = typeof value === 'object';
  if (arity === 'single') return isList ? value[0] : value;
  return isList ? value : [String(value)];
}
