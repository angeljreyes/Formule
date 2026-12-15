/**
 * Estado del llenado de un formulario en la interfaz: respuestas en curso, qué preguntas manipuló
 * el usuario y qué errores corresponde mostrarle.
 *
 * Un error de una pregunta visible solo se muestra si:
 * - el usuario modificó la pregunta y luego la abandonó (`setAnswer` seguido de `leave`), o
 * - el usuario intentó enviar el formulario.
 * Una vez visible, el error se recalcula en vivo: desaparece apenas se corrige la respuesta.
 */
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';
import type {
  AnswerError,
  Answers,
  AnswerValue,
  Form,
  FormState,
  QuestionId,
  Submission,
} from '@/domain';

export type SubmitResult =
  | { ok: true; submission: Submission }
  /**
   * `invalidQuestionIds` son las preguntas visibles con errores, en `order`. Si está vacío, el
   * formulario no acepta respuestas (no está publicado).
   */
  | { ok: false; invalidQuestionIds: QuestionId[] };

export interface FormFill {
  /** Visibilidad, preguntas visibles, errores de validación, progreso y `canSubmit`. */
  state: ComputedRef<FormState>;
  answers: Readonly<Ref<Answers>>;
  /** Errores que deben mostrarse al usuario, por pregunta. Solo contiene preguntas con errores. */
  shownErrors: ComputedRef<Readonly<Record<QuestionId, AnswerError[]>>>;
  /** Guarda la respuesta de una pregunta (`undefined` la borra) y la marca como modificada. */
  setAnswer(questionId: QuestionId, value: AnswerValue | undefined): void;
  /** El usuario abandonó la pregunta (p. ej. blur). Si la había modificado, sus errores se muestran. */
  leave(questionId: QuestionId): void;
  /** Intenta enviar: desde ahora se muestran todos los errores de las preguntas visibles. */
  submit(): SubmitResult;
}

export function useFormFill(form: MaybeRefOrGetter<Form>): FormFill {
  void form;
  throw new Error('No implementado');
}
