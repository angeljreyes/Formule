/**
 * Valores iniciales de los elementos que crea el editor. El generador de ids se recibe como
 * parámetro para que el dominio siga siendo determinista.
 */
import type { ChoiceOption, Form, Question, QuestionType } from './types';

export type NewId = () => string;

/** Borrador vacío: sin título ni preguntas. */
export function createForm(newId: NewId): Form {
  void newId;
  throw new Error('No implementado');
}

/**
 * Pregunta nueva, obligatoria y sin enunciado. Las de opciones empiezan con dos opciones vacías y
 * la escala va de 1 a 5. El `order` definitivo se asigna al insertarla.
 */
export function createQuestion(type: QuestionType, newId: NewId): Question {
  void [type, newId];
  throw new Error('No implementado');
}

/** Opción vacía. El `order` definitivo se asigna al insertarla. */
export function createOption(newId: NewId): ChoiceOption {
  void newId;
  throw new Error('No implementado');
}
