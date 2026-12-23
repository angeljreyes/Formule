/**
 * Edición de reglas de visibilidad sin grupos anidados: una acción, una lógica y una lista de
 * comparaciones. Es la forma que maneja el editor; el modelo guarda siempre un `VisibilityRule`.
 */
import type { Comparison, ConditionGroup, Operator, VisibilityRule } from './conditions';
import type { Question } from './types';

export interface FlatRule {
  action: VisibilityRule['action'];
  logic: ConditionGroup['logic'];
  comparisons: Comparison[];
}

/** Vista plana de la regla, o `undefined` si tiene grupos anidados y no se puede aplanar. */
export function toFlatRule(rule: VisibilityRule): FlatRule | undefined {
  void rule;
  throw new Error('No implementado');
}

/** Regla del modelo, siempre con un grupo como raíz. Sin comparaciones no hay regla. */
export function fromFlatRule(flat: FlatRule): VisibilityRule | undefined {
  void flat;
  throw new Error('No implementado');
}

/** Indica qué valor necesita el operador: ninguno, uno solo o una lista de ids de opción. */
export function operatorArity(operator: Operator): 'none' | 'single' | 'list' {
  void operator;
  throw new Error('No implementado');
}

/** Comparación inicial para una pregunta de origen: igualdad (o inclusión), todavía sin valor. */
export function createComparison(source: Question): Comparison {
  void source;
  throw new Error('No implementado');
}

/** Cambia el operador y conserva el valor cuando se puede adaptar al nuevo operador. */
export function changeOperator(comparison: Comparison, operator: Operator): Comparison {
  void [comparison, operator];
  throw new Error('No implementado');
}
