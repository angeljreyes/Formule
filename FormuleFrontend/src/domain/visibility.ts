import { answeredSource, evaluateConditionWith } from './conditions';
import type { Answers, Form, Question, QuestionId } from './types';
import { answerOf, sortByOrder } from './values';

/** Visibilidad de cada pregunta del formulario, indexada por id. */
export type VisibilityMap = Readonly<Record<QuestionId, boolean>>;

/**
 * Calcula qué preguntas están visibles dadas las respuestas actuales.
 *
 * Recorre las preguntas por `order` (no por posición en el arreglo) en un solo paso:
 * - Sin regla, la pregunta es visible.
 * - `show`: visible solo si la condición se cumple.
 * - `hide`: visible solo si la condición no se cumple.
 * Las preguntas ocultas se tratan como sin respuesta al evaluar las reglas posteriores,
 * lo que produce el efecto cascada. Las referencias a preguntas que no son previas
 * (posteriores, la propia o inexistentes) se tratan como sin respuesta.
 * No modifica sus argumentos.
 */
export function evaluateVisibility(form: Form, answers: Answers): VisibilityMap {
  // Solo contiene las preguntas ya evaluadas, es decir, las previas a la actual.
  const evaluated = new Map<QuestionId, { question: Question; visible: boolean }>();

  for (const question of sortByOrder(form.questions)) {
    let visible = true;

    if (question.visibility) {
      const { action, condition } = question.visibility;
      const met = evaluateConditionWith(condition, (sourceId) => {
        const source = evaluated.get(sourceId);
        if (!source?.visible) return undefined;
        return answeredSource(source.question, answerOf(answers, sourceId));
      });
      visible = action === 'show' ? met : !met;
    }

    if (!evaluated.has(question.id)) evaluated.set(question.id, { question, visible });
  }

  return Object.fromEntries([...evaluated].map(([id, { visible }]) => [id, visible]));
}
