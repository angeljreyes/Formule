/**
 * Estado del llenado de un formulario en la interfaz: respuestas en curso, qué preguntas manipuló
 * el usuario y qué errores corresponde mostrarle.
 *
 * Un error de una pregunta visible solo se muestra si:
 * - el usuario modificó la pregunta y luego la abandonó (`setAnswer` seguido de `leave`), o
 * - el usuario intentó enviar el formulario.
 * Una vez visible, el error se recalcula en vivo: desaparece apenas se corrige la respuesta.
 */
import { computed, shallowRef, toValue } from 'vue';
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';
import {
  buildSubmission,
  computeFormState,
  type AnswerError,
  type Answers,
  type AnswerValue,
  type Form,
  type FormState,
  type QuestionId,
  type Submission,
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
  const answers = shallowRef<Answers>({});
  /** Preguntas que el usuario modificó al menos una vez. */
  const dirty = shallowRef<ReadonlySet<QuestionId>>(new Set());
  /** Preguntas modificadas y luego abandonadas: sus errores ya se muestran. */
  const touched = shallowRef<ReadonlySet<QuestionId>>(new Set());
  const submitAttempted = shallowRef(false);

  const state = computed(() => computeFormState(toValue(form), answers.value));

  const shownErrors = computed(() => {
    const { errors } = state.value;
    if (submitAttempted.value) return errors;
    return Object.fromEntries(Object.entries(errors).filter(([id]) => touched.value.has(id)));
  });

  function setAnswer(questionId: QuestionId, value: AnswerValue | undefined): void {
    const { [questionId]: _previous, ...rest } = answers.value;
    answers.value = value === undefined ? rest : { ...rest, [questionId]: value };
    if (!dirty.value.has(questionId)) dirty.value = new Set(dirty.value).add(questionId);
  }

  function leave(questionId: QuestionId): void {
    if (dirty.value.has(questionId) && !touched.value.has(questionId)) {
      touched.value = new Set(touched.value).add(questionId);
    }
  }

  function submit(): SubmitResult {
    submitAttempted.value = true;
    const current = state.value;
    if (current.canSubmit) {
      return { ok: true, submission: buildSubmission(toValue(form), answers.value) };
    }
    const invalidQuestionIds = current.visibleQuestions
      .map((question) => question.id)
      .filter((id) => Object.hasOwn(current.errors, id));
    return { ok: false, invalidQuestionIds };
  }

  return {
    state,
    answers: computed(() => answers.value),
    shownErrors,
    setAnswer,
    leave,
    submit,
  };
}
