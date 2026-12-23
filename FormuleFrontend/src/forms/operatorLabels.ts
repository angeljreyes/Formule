/** Textos de las comparaciones del editor de reglas, redactados para leerse tras la pregunta. */
import type { Operator, QuestionType } from '@/domain';

/** Texto del operador según el tipo de la pregunta de origen: "es", "contiene", "es mayor que". */
export function operatorLabel(type: QuestionType, operator: Operator): string {
  void [type, operator];
  throw new Error('No implementado');
}
