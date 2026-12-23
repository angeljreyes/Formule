import { LIST_OPERATORS, supportsOperator, type Comparison, type Condition } from './conditions';
import type { Form, OptionId, Question, QuestionId } from './types';
import { isStringArray, isOnStep, isValidIsoDate } from './values';

export type DefinitionErrorCode =
  // Formulario
  | 'emptyTitle'
  /** El formulario no tiene preguntas: no se puede publicar ni responder. */
  | 'noQuestions'
  | 'duplicateQuestionId'
  | 'duplicateQuestionOrder'
  // Preguntas
  | 'emptyQuestionText'
  | 'missingOptions'
  | 'duplicateOptionId'
  | 'emptyOptionText'
  | 'invalidLengthRange'
  | 'invalidSelectionRange'
  | 'invalidScaleRange'
  | 'invalidScaleStep'
  | 'invalidDateRange'
  // Reglas de visibilidad
  | 'ruleUnknownQuestion'
  | 'ruleSelfReference'
  | 'ruleForwardReference'
  | 'ruleIncompatibleOperator'
  | 'ruleMissingValue'
  | 'ruleInvalidValue'
  | 'ruleEmptyGroup';

export interface DefinitionError {
  code: DefinitionErrorCode;
  /** Pregunta donde está el problema (la dueña de la regla, en errores de reglas). */
  questionId?: QuestionId;
  optionId?: OptionId;
  /** En errores de reglas: la pregunta de origen referenciada por la comparación. */
  sourceQuestionId?: QuestionId;
}

/**
 * Verifica que un formulario esté bien construido antes de publicarlo o llenarlo.
 * Devuelve todos los errores encontrados; una lista vacía significa formulario válido.
 */
export function validateFormDefinition(form: Form): DefinitionError[] {
  const errors: DefinitionError[] = [];

  if (form.title.trim() === '') errors.push({ code: 'emptyTitle' });
  if (form.questions.length === 0) errors.push({ code: 'noQuestions' });

  const questionsById = new Map<QuestionId, Question>();
  const orders = new Set<number>();
  for (const question of form.questions) {
    if (questionsById.has(question.id)) {
      errors.push({ code: 'duplicateQuestionId', questionId: question.id });
    } else {
      questionsById.set(question.id, question);
    }
    if (orders.has(question.order)) {
      errors.push({ code: 'duplicateQuestionOrder', questionId: question.id });
    }
    orders.add(question.order);
  }

  for (const question of form.questions) {
    errors.push(...validateQuestion(question));
    if (question.visibility) {
      errors.push(...validateCondition(question.visibility.condition, question, questionsById));
    }
  }

  return errors;
}

function validateQuestion(question: Question): DefinitionError[] {
  const errors: DefinitionError[] = [];
  const error = (code: DefinitionErrorCode) => {
    errors.push({ code, questionId: question.id });
  };

  if (question.text.trim() === '') error('emptyQuestionText');

  switch (question.type) {
    case 'text': {
      const { minLength, maxLength } = question;
      if (
        !isOptionalCount(minLength, 0) ||
        !isOptionalCount(maxLength, 1) ||
        (minLength !== undefined && maxLength !== undefined && minLength > maxLength)
      ) {
        error('invalidLengthRange');
      }
      break;
    }

    case 'singleChoice':
    case 'multipleChoice': {
      if (question.options.length === 0) error('missingOptions');
      const seen = new Set<OptionId>();
      for (const option of question.options) {
        if (seen.has(option.id)) {
          errors.push({ code: 'duplicateOptionId', questionId: question.id, optionId: option.id });
        }
        seen.add(option.id);
        if (option.text.trim() === '') {
          errors.push({ code: 'emptyOptionText', questionId: question.id, optionId: option.id });
        }
      }

      if (question.type === 'multipleChoice') {
        const { minSelections, maxSelections } = question;
        if (
          !isOptionalCount(minSelections, 0) ||
          !isOptionalCount(maxSelections, 1) ||
          (minSelections !== undefined && minSelections > question.options.length) ||
          (minSelections !== undefined &&
            maxSelections !== undefined &&
            minSelections > maxSelections)
        ) {
          error('invalidSelectionRange');
        }
      }
      break;
    }

    case 'scale': {
      const { min, max, step } = question;
      const validRange = Number.isFinite(min) && Number.isFinite(max) && min < max;
      if (!validRange) error('invalidScaleRange');
      if (!(Number.isFinite(step) && step > 0) || (validRange && !isOnStep(max, min, step))) {
        error('invalidScaleStep');
      }
      break;
    }

    case 'date': {
      const { minDate, maxDate } = question;
      if (
        (minDate !== undefined && !isValidIsoDate(minDate)) ||
        (maxDate !== undefined && !isValidIsoDate(maxDate)) ||
        (minDate !== undefined && maxDate !== undefined && minDate > maxDate)
      ) {
        error('invalidDateRange');
      }
      break;
    }
  }

  return errors;
}

/** Un límite opcional de cantidad: ausente, o un entero mayor o igual a `minimum`. */
function isOptionalCount(value: number | undefined, minimum: number): boolean {
  return value === undefined || (Number.isInteger(value) && value >= minimum);
}

function validateCondition(
  condition: Condition,
  owner: Question,
  questionsById: ReadonlyMap<QuestionId, Question>,
): DefinitionError[] {
  if (condition.kind === 'group') {
    if (condition.conditions.length === 0) {
      return [{ code: 'ruleEmptyGroup', questionId: owner.id }];
    }
    return condition.conditions.flatMap((child) => validateCondition(child, owner, questionsById));
  }

  const code = validateComparison(condition, owner, questionsById);
  return code ? [{ code, questionId: owner.id, sourceQuestionId: condition.questionId }] : [];
}

/**
 * Problema de una comparación dentro de la regla de `owner`, o `undefined` si es válida. Permite
 * señalar la condición exacta cuando una regla tiene varias.
 */
export function validateComparison(
  comparison: Comparison,
  owner: Question,
  questionsById: ReadonlyMap<QuestionId, Question>,
): DefinitionErrorCode | undefined {
  const { questionId, operator, value } = comparison;

  if (questionId === owner.id) return 'ruleSelfReference';
  const source = questionsById.get(questionId);
  if (!source) return 'ruleUnknownQuestion';
  if (source.order >= owner.order) return 'ruleForwardReference';
  if (!supportsOperator(source.type, operator)) return 'ruleIncompatibleOperator';
  if (operator === 'isAnswered' || operator === 'isNotAnswered') return undefined;
  if (value === undefined) return 'ruleMissingValue';
  return isValidComparisonValue(source, comparison) ? undefined : 'ruleInvalidValue';
}

function isValidComparisonValue(source: Question, { operator, value }: Comparison): boolean {
  switch (source.type) {
    case 'text':
      return typeof value === 'string';
    case 'singleChoice':
    case 'multipleChoice': {
      const optionIds = new Set(source.options.map((option) => option.id));
      if (LIST_OPERATORS.has(operator)) {
        return isStringArray(value) && value.length > 0 && value.every((id) => optionIds.has(id));
      }
      return typeof value === 'string' && optionIds.has(value);
    }
    case 'scale':
      return typeof value === 'number' && Number.isFinite(value);
    case 'date':
      return isValidIsoDate(value);
  }
}
