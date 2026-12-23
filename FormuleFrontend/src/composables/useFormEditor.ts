/**
 * Estado de la edición de un formulario: el formulario en curso, las acciones que lo modifican y qué
 * errores de definición corresponde mostrar.
 *
 * Los errores por campos que faltan (título, enunciado, opciones o preguntas) solo se muestran tras
 * intentar publicar. Los demás, como una regla rota al reordenar, se muestran al instante.
 *
 * Un formulario que no es borrador está bloqueado: las acciones de edición no tienen efecto.
 */
import type { ComputedRef, Ref } from 'vue';
import type {
  ChoiceQuestion,
  DefinitionError,
  Form,
  NewId,
  OptionId,
  Question,
  QuestionId,
  QuestionType,
} from '@/domain';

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

export function useFormEditor(initial: Form, newId?: NewId): FormEditor {
  void [initial, newId];
  throw new Error('No implementado');
}
