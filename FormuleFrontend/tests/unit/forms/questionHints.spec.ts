import { describe, expect, it } from 'vitest';

import { questionHint } from '@/forms/questionHints';
import {
  aDateQuestion,
  aMultipleChoiceQuestion,
  aScaleQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
} from '../helpers/builders';

describe('questionHint', () => {
  it('texto: indica el mínimo de caracteres; el máximo lo controla el campo', () => {
    expect(questionHint(aTextQuestion('q', { minLength: 10, maxLength: 500 }))).toBe(
      'Mínimo 10 caracteres.',
    );
    expect(questionHint(aTextQuestion('q', { maxLength: 500 }))).toBeUndefined();
  });

  it.each([
    [{}, 'Puedes elegir varias.'],
    [{ minSelections: 1 }, 'Elige al menos 1 opción.'],
    [{ maxSelections: 3 }, 'Elige hasta 3 opciones.'],
    [{ minSelections: 2, maxSelections: 3 }, 'Elige entre 2 y 3 opciones.'],
    [{ minSelections: 2, maxSelections: 2 }, 'Elige 2 opciones.'],
  ])('selección múltiple %o', (limits, expected) => {
    expect(questionHint(aMultipleChoiceQuestion('q', ['a', 'b', 'c'], limits))).toBe(expected);
  });

  it('fecha: indica el rango permitido', () => {
    expect(questionHint(aDateQuestion('q', { minDate: '2027-01-15', maxDate: '2027-03-31' }))).toBe(
      'Entre el 15 de enero de 2027 y el 31 de marzo de 2027.',
    );
    expect(questionHint(aDateQuestion('q', { minDate: '2027-01-15' }))).toBe(
      'A partir del 15 de enero de 2027.',
    );
    expect(questionHint(aDateQuestion('q', { maxDate: '2027-03-31' }))).toBe(
      'Hasta el 31 de marzo de 2027.',
    );
    expect(questionHint(aDateQuestion('q'))).toBeUndefined();
  });

  it('selección única y escala no tienen pista', () => {
    expect(questionHint(aSingleChoiceQuestion('q'))).toBeUndefined();
    expect(questionHint(aScaleQuestion('q'))).toBeUndefined();
  });
});
