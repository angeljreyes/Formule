/**
 * Constructores de datos para las pruebas del dominio. Generan objetos válidos con
 * valores por defecto razonables para que cada prueba declare solo lo que le importa.
 */
import type {
  ChoiceOption,
  Comparison,
  ComparisonValue,
  Condition,
  ConditionGroup,
  DateQuestion,
  Form,
  MultipleChoiceQuestion,
  Operator,
  Question,
  ScaleQuestion,
  SingleChoiceQuestion,
  TextQuestion,
  VisibilityRule,
} from '@/domain';

type Overrides<Q extends Question> = Partial<Omit<Q, 'id' | 'type'>>;

/** Crea un formulario publicado. Renumera `order` de las preguntas según su posición (1, 2, 3...). */
export function aForm(
  questions: Question[],
  overrides: Partial<Omit<Form, 'questions'>> = {},
): Form {
  return {
    id: 'form-1',
    title: 'Formulario de prueba',
    status: 'published',
    ...overrides,
    questions: questions.map((question, index) => ({ ...question, order: index + 1 })),
  };
}

export function aTextQuestion(id: string, overrides: Overrides<TextQuestion> = {}): TextQuestion {
  return { id, type: 'text', text: `Pregunta ${id}`, required: false, order: 1, ...overrides };
}

export function options(...ids: string[]): ChoiceOption[] {
  return ids.map((id, index) => ({ id, text: `Opción ${id}`, order: index + 1 }));
}

export function aSingleChoiceQuestion(
  id: string,
  optionIds: string[] = ['a', 'b', 'c'],
  overrides: Overrides<SingleChoiceQuestion> = {},
): SingleChoiceQuestion {
  return {
    id,
    type: 'singleChoice',
    text: `Pregunta ${id}`,
    required: false,
    order: 1,
    options: options(...optionIds),
    ...overrides,
  };
}

export function aMultipleChoiceQuestion(
  id: string,
  optionIds: string[] = ['a', 'b', 'c'],
  overrides: Overrides<MultipleChoiceQuestion> = {},
): MultipleChoiceQuestion {
  return {
    id,
    type: 'multipleChoice',
    text: `Pregunta ${id}`,
    required: false,
    order: 1,
    options: options(...optionIds),
    ...overrides,
  };
}

/** Escala de 1 a 5 con paso 1 por defecto. */
export function aScaleQuestion(
  id: string,
  overrides: Overrides<ScaleQuestion> = {},
): ScaleQuestion {
  return {
    id,
    type: 'scale',
    text: `Pregunta ${id}`,
    required: false,
    order: 1,
    min: 1,
    max: 5,
    step: 1,
    ...overrides,
  };
}

export function aDateQuestion(id: string, overrides: Overrides<DateQuestion> = {}): DateQuestion {
  return { id, type: 'date', text: `Pregunta ${id}`, required: false, order: 1, ...overrides };
}

export function cmp(questionId: string, operator: Operator, value?: ComparisonValue): Comparison {
  return value === undefined
    ? { kind: 'comparison', questionId, operator }
    : { kind: 'comparison', questionId, operator, value };
}

export function and(...conditions: Condition[]): ConditionGroup {
  return { kind: 'group', logic: 'and', conditions };
}

export function or(...conditions: Condition[]): ConditionGroup {
  return { kind: 'group', logic: 'or', conditions };
}

export function showIf(condition: Condition): VisibilityRule {
  return { action: 'show', condition };
}

export function hideIf(condition: Condition): VisibilityRule {
  return { action: 'hide', condition };
}

/** Congela un objeto en profundidad para comprobar que las funciones no mutan sus entradas. */
export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const nested of Object.values(value)) deepFreeze(nested);
  }
  return value;
}

/** Generador de ids predecibles: `id-1`, `id-2`, ... */
export function sequentialIds(): () => string {
  let count = 0;
  return () => `id-${++count}`;
}
