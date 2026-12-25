/** Mensajes en español para los errores de definición, dirigidos a quien edita el formulario. */
import type { DefinitionError, DefinitionErrorCode } from '@/domain';

const MESSAGES: Record<DefinitionErrorCode, string> = {
  emptyTitle: 'Escribe un título.',
  noQuestions: 'Agrega al menos una pregunta.',
  duplicateQuestionId: 'Esta pregunta está repetida. Elimínala y vuelve a crearla.',
  duplicateQuestionOrder: 'Esta pregunta comparte posición con otra. Cámbiala de lugar.',
  emptyQuestionText: 'Escribe la pregunta.',
  missingOptions: 'Agrega al menos una opción.',
  duplicateOptionId: 'Esta opción está repetida. Elimínala y vuelve a crearla.',
  emptyOptionText: 'Escribe el texto de la opción o elimínala.',
  invalidLengthRange: 'Revisa los límites de caracteres: el mínimo no puede superar al máximo.',
  invalidSelectionRange:
    'Revisa los límites de selecciones: el mínimo no puede superar al máximo ni a la cantidad de opciones.',
  invalidScaleRange: 'El valor inicial de la escala debe ser menor que el final.',
  invalidScaleStep: 'Los saltos deben ser mayores que cero y llegar justo al valor final.',
  invalidDateRange: 'La primera fecha permitida no puede ser posterior a la última.',
  ruleUnknownQuestion: 'Esta condición depende de una pregunta que ya no existe. Elige otra.',
  ruleSelfReference: 'Una pregunta no puede depender de sí misma. Elige otra.',
  ruleForwardReference:
    'Esta condición depende de una pregunta que está más adelante. Elige una anterior o cambia el orden.',
  ruleIncompatibleOperator:
    'Esta comparación no sirve para el tipo de pregunta elegido. Elige otra comparación.',
  ruleMissingValue: 'Completa el valor de la condición.',
  ruleInvalidValue: 'El valor de la condición no es válido para esa pregunta. Elige otro.',
  ruleEmptyGroup: 'La regla no tiene condiciones. Agrega una o quita la regla.',
};

export function definitionErrorMessage(error: DefinitionError): string {
  return MESSAGES[error.code];
}
