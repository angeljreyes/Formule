import { describe, expect, it } from 'vitest';

import { OPERATORS_BY_TYPE, type Operator, type QuestionType } from '@/domain';
import { operatorLabel } from '@/forms/operatorLabels';

const types = Object.keys(OPERATORS_BY_TYPE) as QuestionType[];

describe('operatorLabel', () => {
  it.each(types)('los operadores de %s tienen textos no vacíos y distintos entre sí', (type) => {
    const labels = OPERATORS_BY_TYPE[type].map((operator) => operatorLabel(type, operator));

    expect(labels.every((label) => label.trim() !== '')).toBe(true);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it.each<[QuestionType, Operator, string]>([
    ['text', 'isAnswered', 'tiene respuesta'],
    ['text', 'isNotAnswered', 'no tiene respuesta'],
    ['text', 'contains', 'contiene'],
    ['singleChoice', 'equals', 'es'],
    ['singleChoice', 'in', 'es alguna de'],
    ['multipleChoice', 'includes', 'incluye'],
    ['multipleChoice', 'includesAll', 'incluye todas'],
    ['scale', 'greaterThan', 'es mayor que'],
    ['date', 'onOrBefore', 'es hasta el'],
  ])('%s / %s → "%s"', (type, operator, label) => {
    expect(operatorLabel(type, operator)).toBe(label);
  });
});
