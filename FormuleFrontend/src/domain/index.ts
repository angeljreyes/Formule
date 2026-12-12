/**
 * API pública del dominio de Formule. Los módulos internos (p. ej. `values.ts`) y las
 * piezas internas del motor de reglas no se exportan desde aquí.
 */
export type * from './types';
export {
  OPERATORS_BY_TYPE,
  evaluateCondition,
  supportsOperator,
  type Comparison,
  type ComparisonValue,
  type Condition,
  type ConditionContext,
  type ConditionGroup,
  type Operator,
  type VisibilityRule,
} from './conditions';
export { isAnswered } from './answers';
export { evaluateVisibility, type VisibilityMap } from './visibility';
export { validateAnswer, type AnswerError, type AnswerErrorCode } from './answerValidation';
export {
  validateFormDefinition,
  type DefinitionError,
  type DefinitionErrorCode,
} from './formValidation';
export {
  buildSubmission,
  computeFormState,
  type FormProgress,
  type FormState,
  type Submission,
  type SubmissionAnswer,
} from './formState';
