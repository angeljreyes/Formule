/**
 * Valores iniciales de los elementos que crea el editor. El generador de ids se recibe como
 * parámetro para que el dominio siga siendo determinista.
 */
import type { ChoiceOption, Form, Question, QuestionType } from './types';

export type NewId = () => string;

/** Borrador vacío: sin título ni preguntas. */
export function createForm(newId: NewId): Form {
  return { id: newId(), title: '', status: 'draft', questions: [] };
}

/**
 * Pregunta nueva, obligatoria y sin enunciado. Las de opciones empiezan con dos opciones vacías y
 * la escala va de 1 a 5. El `order` definitivo se asigna al insertarla.
 */
export function createQuestion(type: QuestionType, newId: NewId): Question {
  const base = { id: newId(), text: '', required: true, order: 1 };
  switch (type) {
    case 'singleChoice':
    case 'multipleChoice':
      return {
        ...base,
        type,
        options: [createOption(newId), { ...createOption(newId), order: 2 }],
      };
    case 'scale':
      return { ...base, type, min: 1, max: 5, step: 1 };
    case 'text':
    case 'date':
      return { ...base, type };
  }
}

/** Opción vacía. El `order` definitivo se asigna al insertarla. */
export function createOption(newId: NewId): ChoiceOption {
  return { id: newId(), text: '', order: 1 };
}
