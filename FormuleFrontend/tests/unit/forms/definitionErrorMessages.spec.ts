import { describe, expect, it } from 'vitest';

import type { DefinitionErrorCode } from '@/domain';
import { definitionErrorMessage } from '@/forms/definitionErrorMessages';

/** El tipo obliga a incluir aquí cualquier código nuevo. */
const CODES: Record<DefinitionErrorCode, true> = {
  emptyTitle: true,
  noQuestions: true,
  duplicateQuestionId: true,
  duplicateQuestionOrder: true,
  emptyQuestionText: true,
  missingOptions: true,
  duplicateOptionId: true,
  emptyOptionText: true,
  invalidLengthRange: true,
  invalidSelectionRange: true,
  invalidScaleRange: true,
  invalidScaleStep: true,
  invalidDateRange: true,
  ruleUnknownQuestion: true,
  ruleSelfReference: true,
  ruleForwardReference: true,
  ruleIncompatibleOperator: true,
  ruleMissingValue: true,
  ruleInvalidValue: true,
  ruleEmptyGroup: true,
};

describe('definitionErrorMessage', () => {
  it.each(Object.keys(CODES) as DefinitionErrorCode[])('%s tiene un mensaje', (code) => {
    const message = definitionErrorMessage({ code });

    expect(message).toMatch(/\.$/);
    expect(message).not.toContain(code);
  });

  it.each<[DefinitionErrorCode, string]>([
    ['emptyTitle', 'Escribe un título.'],
    ['noQuestions', 'Agrega al menos una pregunta.'],
    ['emptyQuestionText', 'Escribe la pregunta.'],
    ['emptyOptionText', 'Escribe el texto de la opción o elimínala.'],
    ['ruleMissingValue', 'Completa el valor de la condición.'],
    [
      'ruleForwardReference',
      'Esta condición depende de una pregunta que está más adelante. Elige una anterior o cambia el orden.',
    ],
  ])('%s → "%s"', (code, message) => {
    expect(definitionErrorMessage({ code })).toBe(message);
  });
});
