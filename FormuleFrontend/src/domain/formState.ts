import { isAnswered } from './answers';
import { validateAnswer, type AnswerError } from './answerValidation';
import type { Answers, AnswerValue, Form, FormId, Question, QuestionId } from './types';
import { answerOf, sortByOrder } from './values';
import { evaluateVisibility, type VisibilityMap } from './visibility';

export interface FormProgress {
  /** Preguntas visibles con respuesta. */
  answered: number;
  /** Total de preguntas visibles. */
  total: number;
}

export interface FormState {
  visibility: VisibilityMap;
  /** Preguntas visibles ordenadas por `order`. */
  visibleQuestions: Question[];
  /** Errores de respuesta de las preguntas visibles; solo contiene preguntas con errores. */
  errors: Readonly<Record<QuestionId, AnswerError[]>>;
  progress: FormProgress;
  /** El formulario está publicado y no hay errores en las preguntas visibles. */
  canSubmit: boolean;
}

export interface SubmissionAnswer {
  questionId: QuestionId;
  value: AnswerValue;
}

export interface Submission {
  formId: FormId;
  /** Respuestas de preguntas visibles y contestadas, en el orden de las preguntas. */
  answers: SubmissionAnswer[];
}

/** Estado completo del llenado: visibilidad, errores, progreso y si se puede enviar. */
export function computeFormState(form: Form, answers: Answers): FormState {
  const visibility = evaluateVisibility(form, answers);
  const visibleQuestions = visibleInOrder(form, visibility);

  let answered = 0;
  const errorEntries: [QuestionId, AnswerError[]][] = [];
  for (const question of visibleQuestions) {
    const value = answerOf(answers, question.id);
    if (isAnswered(question, value)) answered++;
    const questionErrors = validateAnswer(question, value);
    if (questionErrors.length > 0) errorEntries.push([question.id, questionErrors]);
  }

  return {
    visibility,
    visibleQuestions,
    errors: Object.fromEntries(errorEntries),
    progress: { answered, total: visibleQuestions.length },
    canSubmit: form.status === 'published' && errorEntries.length === 0,
  };
}

/**
 * Arma el envío con las respuestas de las preguntas visibles y contestadas, ignorando
 * las ocultas (aunque conserven respuesta) y los ids que no pertenecen al formulario.
 * No valida: usar `computeFormState(...).canSubmit` antes de enviar.
 */
export function buildSubmission(form: Form, answers: Answers): Submission {
  const visibility = evaluateVisibility(form, answers);
  const submitted: SubmissionAnswer[] = [];

  for (const question of visibleInOrder(form, visibility)) {
    const value = answerOf(answers, question.id);
    if (isAnswered(question, value)) {
      // Copia las listas para que el envío no comparta referencias con el estado de llenado.
      submitted.push({ questionId: question.id, value: Array.isArray(value) ? [...value] : value });
    }
  }

  return { formId: form.id, answers: submitted };
}

function visibleInOrder(form: Form, visibility: VisibilityMap): Question[] {
  return sortByOrder(form.questions).filter((question) => visibility[question.id] === true);
}
