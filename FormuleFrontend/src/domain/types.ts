/**
 * Modelo de dominio de Formule: formularios, tipos de pregunta y respuestas.
 *
 * Todo el modelo son datos planos serializables a JSON (lo que viaja por la API),
 * sin clases ni métodos. La lógica vive en funciones puras en los demás módulos.
 */
import type { VisibilityRule } from './conditions';

export type FormId = string;
export type QuestionId = string;
export type OptionId = string;

/** Fecha de calendario en formato ISO 8601 `YYYY-MM-DD` (sin hora ni zona horaria). */
export type IsoDate = string;

export type FormStatus = 'draft' | 'published' | 'closed';

export type QuestionType = 'text' | 'singleChoice' | 'multipleChoice' | 'scale' | 'date';

export interface ChoiceOption {
  id: OptionId;
  text: string;
  order: number;
}

interface QuestionBase<T extends QuestionType> {
  id: QuestionId;
  type: T;
  text: string;
  description?: string;
  required: boolean;
  /** Posición de la pregunta en el formulario. Debe ser única dentro del formulario. */
  order: number;
  /**
   * Regla que decide si la pregunta se muestra. Sin regla, la pregunta siempre es visible.
   * La regla solo puede depender de preguntas con `order` menor.
   */
  visibility?: VisibilityRule;
}

export interface TextQuestion extends QuestionBase<'text'> {
  minLength?: number;
  maxLength?: number;
  multiline?: boolean;
}

export interface SingleChoiceQuestion extends QuestionBase<'singleChoice'> {
  options: ChoiceOption[];
}

export interface MultipleChoiceQuestion extends QuestionBase<'multipleChoice'> {
  options: ChoiceOption[];
  minSelections?: number;
  maxSelections?: number;
}

export interface ScaleQuestion extends QuestionBase<'scale'> {
  min: number;
  max: number;
  step: number;
  minLabel?: string;
  maxLabel?: string;
}

export interface DateQuestion extends QuestionBase<'date'> {
  minDate?: IsoDate;
  maxDate?: IsoDate;
}

export type Question =
  TextQuestion | SingleChoiceQuestion | MultipleChoiceQuestion | ScaleQuestion | DateQuestion;

export type ChoiceQuestion = SingleChoiceQuestion | MultipleChoiceQuestion;

/** Tipo de valor de respuesta esperado para cada tipo de pregunta. */
export interface AnswerValueByType {
  text: string;
  singleChoice: OptionId;
  multipleChoice: OptionId[];
  scale: number;
  date: IsoDate;
}

export type AnswerValue = AnswerValueByType[QuestionType];

/**
 * Respuestas en curso de quien llena el formulario, indexadas por id de pregunta.
 * Puede contener respuestas de preguntas que hoy están ocultas: se conservan por si
 * la pregunta vuelve a mostrarse, pero no se validan ni se envían.
 */
export type Answers = Readonly<Record<QuestionId, AnswerValue | undefined>>;

export interface Form {
  id: FormId;
  title: string;
  description?: string;
  status: FormStatus;
  questions: Question[];
}
