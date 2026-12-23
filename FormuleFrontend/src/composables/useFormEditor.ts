/**
 * Estado de la edición de un formulario: el formulario en curso, las acciones que lo modifican y qué
 * errores de definición corresponde mostrar.
 *
 * Los errores por campos que faltan (título, enunciado, opciones o preguntas) solo se muestran tras
 * intentar publicar. Los demás, como una regla rota al reordenar, se muestran al instante.
 *
 * Un formulario que no es borrador está bloqueado: las acciones de edición no tienen efecto.
 */
import { computed, shallowRef } from 'vue';
import type { ComputedRef, Ref } from 'vue';
import {
  convertChoiceQuestion,
  createOption,
  createQuestion,
  insertOption,
  insertQuestion,
  moveQuestion,
  removeOption,
  removeQuestion,
  updateQuestion,
  validateFormDefinition,
} from '@/domain';
import type {
  ChoiceQuestion,
  DefinitionError,
  Form,
  NewId,
  OptionId,
  Question,
  QuestionId,
  QuestionType,
  DefinitionErrorCode,
} from '@/domain';
import { uuidv7 } from '@/utils/uuid';

export type PublishResult = { ok: true } | { ok: false; errors: DefinitionError[] };

export interface FormEditor {
  /** Cada cambio reemplaza el objeto completo. */
  form: Readonly<Ref<Form>>;
  locked: ComputedRef<boolean>;
  shownErrors: ComputedRef<DefinitionError[]>;
  setTitle(title: string): void;
  /** Un texto en blanco elimina la descripción. */
  setDescription(description: string): void;
  /** Inserta una pregunta nueva (al final si no hay `index`) y devuelve su id. */
  addQuestion(type: QuestionType, index?: number): QuestionId | undefined;
  /** Las propiedades opcionales con valor `undefined` se eliminan de la pregunta. */
  updateQuestion(question: Question): void;
  moveQuestion(questionId: QuestionId, toIndex: number): void;
  removeQuestion(questionId: QuestionId): void;
  convertChoiceQuestion(questionId: QuestionId, type: ChoiceQuestion['type']): void;
  /** Inserta una opción vacía (al final si no hay `index`) y devuelve su id. */
  addOption(questionId: QuestionId, index?: number): OptionId | undefined;
  removeOption(questionId: QuestionId, optionId: OptionId): void;
  /** Publica si no hay errores. Si los hay, desde ahora se muestran todos. */
  publish(): PublishResult;
  /** Devuelve el formulario a borrador para poder editarlo. */
  unpublish(): void;
}

/** Errores por campos que faltan: son normales mientras se construye el formulario. */
const INCOMPLETE_CODES: ReadonlySet<DefinitionErrorCode> = new Set([
  'emptyTitle',
  'noQuestions',
  'emptyQuestionText',
  'missingOptions',
  'emptyOptionText',
]);

export function useFormEditor(initial: Form, newId: NewId = uuidv7): FormEditor {
  const form = shallowRef(initial);
  const publishAttempted = shallowRef(false);

  const locked = computed(() => form.value.status !== 'draft');
  const errors = computed(() => validateFormDefinition(form.value));
  const shownErrors = computed(() =>
    publishAttempted.value
      ? errors.value
      : errors.value.filter((error) => !INCOMPLETE_CODES.has(error.code)),
  );

  function edit(change: (current: Form) => Form): void {
    if (!locked.value) form.value = change(form.value);
  }

  function setDescription(description: string): void {
    edit(({ description: _previous, ...rest }) =>
      description.trim() === '' ? rest : { ...rest, description },
    );
  }

  function addQuestion(type: QuestionType, index = form.value.questions.length) {
    if (locked.value) return undefined;
    const question = createQuestion(type, newId);
    edit((current) => insertQuestion(current, question, index));
    return question.id;
  }

  function addOption(questionId: QuestionId, index = Number.POSITIVE_INFINITY) {
    if (locked.value) return undefined;
    const option = createOption(newId);
    edit((current) => insertOption(current, questionId, option, index));
    return option.id;
  }

  function publish(): PublishResult {
    if (errors.value.length > 0) {
      publishAttempted.value = true;
      return { ok: false, errors: errors.value };
    }
    publishAttempted.value = false;
    form.value = { ...form.value, status: 'published' };
    return { ok: true };
  }

  return {
    form: computed(() => form.value),
    locked,
    shownErrors,
    setTitle: (title) => edit((current) => ({ ...current, title })),
    setDescription,
    addQuestion,
    updateQuestion: (question) =>
      edit((current) => updateQuestion(current, withoutUndefined(question))),
    moveQuestion: (questionId, toIndex) =>
      edit((current) => moveQuestion(current, questionId, toIndex)),
    removeQuestion: (questionId) => edit((current) => removeQuestion(current, questionId)),
    convertChoiceQuestion: (questionId, type) =>
      edit((current) => convertChoiceQuestion(current, questionId, type)),
    addOption,
    removeOption: (questionId, optionId) =>
      edit((current) => removeOption(current, questionId, optionId)),
    publish,
    unpublish: () => {
      form.value = { ...form.value, status: 'draft' };
    },
  };
}

function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as T;
}
