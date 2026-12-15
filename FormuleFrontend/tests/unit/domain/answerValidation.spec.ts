import { describe, expect, it } from 'vitest';

import { validateAnswer, type AnswerError, type AnswerErrorCode, type Question } from '@/domain';
import {
  aDateQuestion,
  aMultipleChoiceQuestion,
  aScaleQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
  deepFreeze,
} from '../helpers/builders';

function codes(errors: AnswerError[]): AnswerErrorCode[] {
  return errors.map((error) => error.code);
}

describe('validateAnswer', () => {
  describe('requerida / opcional', () => {
    const emptyValues: [string, Question, unknown][] = [
      ['text undefined', aTextQuestion('q', { required: true }), undefined],
      ['text null', aTextQuestion('q', { required: true }), null],
      ['text vacío', aTextQuestion('q', { required: true }), ''],
      ['text solo espacios', aTextQuestion('q', { required: true }), '   '],
      ['singleChoice vacío', aSingleChoiceQuestion('q', ['a'], { required: true }), ''],
      ['multipleChoice lista vacía', aMultipleChoiceQuestion('q', ['a'], { required: true }), []],
      ['scale undefined', aScaleQuestion('q', { required: true }), undefined],
      ['date vacío', aDateQuestion('q', { required: true }), ''],
    ];

    it.each(emptyValues)('requerida sin respuesta (%s) → required', (_case, question, value) => {
      expect(validateAnswer(question, value)).toEqual([{ questionId: 'q', code: 'required' }]);
    });

    it.each(emptyValues)('opcional sin respuesta (%s) → válida', (_case, question, value) => {
      expect(validateAnswer({ ...question, required: false }, value)).toEqual([]);
    });

    it('las reglas de formato no se aplican a una respuesta opcional vacía', () => {
      const text = aTextQuestion('q', { minLength: 10 });
      const multiple = aMultipleChoiceQuestion('q', ['a', 'b', 'c'], { minSelections: 2 });

      expect(validateAnswer(text, '')).toEqual([]);
      expect(validateAnswer(multiple, [])).toEqual([]);
    });

    it('el cero es una respuesta válida en una escala requerida que lo incluye', () => {
      const question = aScaleQuestion('q', { required: true, min: 0, max: 10 });

      expect(validateAnswer(question, 0)).toEqual([]);
    });
  });

  describe('tipo de valor incorrecto', () => {
    it.each<[string, Question, unknown]>([
      ['text con número', aTextQuestion('q'), 42],
      ['text con lista', aTextQuestion('q'), ['hola']],
      ['singleChoice con lista', aSingleChoiceQuestion('q', ['a']), ['a']],
      ['multipleChoice con texto', aMultipleChoiceQuestion('q', ['a']), 'a'],
      ['multipleChoice con lista de números', aMultipleChoiceQuestion('q', ['a']), [1, 2]],
      ['scale con texto', aScaleQuestion('q'), '3'],
      ['scale con NaN', aScaleQuestion('q'), Number.NaN],
      ['scale con infinito', aScaleQuestion('q'), Number.POSITIVE_INFINITY],
      ['date con número', aDateQuestion('q'), 20261211],
      ['date con objeto Date', aDateQuestion('q'), new Date('2026-12-11')],
    ])('%s → solo invalidType', (_case, question, value) => {
      expect(codes(validateAnswer(question, value))).toEqual(['invalidType']);
    });

    it('invalidType tiene prioridad sobre required', () => {
      expect(codes(validateAnswer(aTextQuestion('q', { required: true }), 42))).toEqual([
        'invalidType',
      ]);
    });
  });

  describe('texto', () => {
    const question = aTextQuestion('comment', { minLength: 5, maxLength: 10 });

    it('acepta un texto dentro de los límites, incluidos los extremos', () => {
      expect(validateAnswer(question, 'Hola!')).toEqual([]);
      expect(validateAnswer(question, '1234567890')).toEqual([]);
    });

    it('rechaza un texto más corto que minLength', () => {
      expect(validateAnswer(question, 'Hola')).toEqual([
        { questionId: 'comment', code: 'tooShort', params: { minLength: 5 } },
      ]);
    });

    it('rechaza un texto más largo que maxLength', () => {
      expect(validateAnswer(question, '12345678901')).toEqual([
        { questionId: 'comment', code: 'tooLong', params: { maxLength: 10 } },
      ]);
    });

    it('mide la longitud sin los espacios al inicio y al final', () => {
      expect(codes(validateAnswer(question, '   Hola   '))).toEqual(['tooShort']);
      expect(validateAnswer(question, '   1234567890   ')).toEqual([]);
    });

    it('sin límites configurados acepta cualquier texto no vacío', () => {
      expect(validateAnswer(aTextQuestion('q'), 'x'.repeat(10_000))).toEqual([]);
    });
  });

  describe('selección única', () => {
    const question = aSingleChoiceQuestion('country', ['cl', 'ar']);

    it('acepta una opción existente', () => {
      expect(validateAnswer(question, 'cl')).toEqual([]);
    });

    it('rechaza una opción que no pertenece a la pregunta', () => {
      expect(validateAnswer(question, 'br')).toEqual([
        { questionId: 'country', code: 'invalidOption', params: { optionId: 'br' } },
      ]);
    });
  });

  describe('selección múltiple', () => {
    const question = aMultipleChoiceQuestion('pets', ['dog', 'cat', 'fish', 'bird'], {
      minSelections: 2,
      maxSelections: 3,
    });

    it('acepta una selección dentro de los límites', () => {
      expect(validateAnswer(question, ['dog', 'cat'])).toEqual([]);
      expect(validateAnswer(question, ['dog', 'cat', 'fish'])).toEqual([]);
    });

    // Sin límites de cantidad, para aislar estas validaciones de tooFew/tooManySelections.
    const unbounded = aMultipleChoiceQuestion('pets', ['dog', 'cat', 'fish', 'bird']);

    it('rechaza opciones que no pertenecen a la pregunta, una vez por opción', () => {
      expect(validateAnswer(unbounded, ['dog', 'lizard', 'snake'])).toEqual([
        { questionId: 'pets', code: 'invalidOption', params: { optionId: 'lizard' } },
        { questionId: 'pets', code: 'invalidOption', params: { optionId: 'snake' } },
      ]);
    });

    it('rechaza opciones repetidas', () => {
      expect(validateAnswer(unbounded, ['dog', 'cat', 'dog'])).toEqual([
        { questionId: 'pets', code: 'duplicateSelection', params: { optionId: 'dog' } },
      ]);
    });

    it('rechaza menos selecciones que minSelections', () => {
      expect(validateAnswer(question, ['dog'])).toEqual([
        { questionId: 'pets', code: 'tooFewSelections', params: { minSelections: 2 } },
      ]);
    });

    it('rechaza más selecciones que maxSelections', () => {
      expect(validateAnswer(question, ['dog', 'cat', 'fish', 'bird'])).toEqual([
        { questionId: 'pets', code: 'tooManySelections', params: { maxSelections: 3 } },
      ]);
    });

    it('sin límites configurados acepta cualquier cantidad de opciones válidas', () => {
      expect(validateAnswer(unbounded, ['dog'])).toEqual([]);
      expect(validateAnswer(unbounded, ['dog', 'cat', 'fish', 'bird'])).toEqual([]);
    });

    it('puede reportar varios errores a la vez', () => {
      expect(codes(validateAnswer(question, ['lizard']))).toEqual(
        expect.arrayContaining(['invalidOption', 'tooFewSelections']),
      );
    });
  });

  describe('escala', () => {
    const question = aScaleQuestion('rating', { min: 1, max: 5, step: 1 });

    it('acepta valores dentro del rango, incluidos los extremos', () => {
      expect(validateAnswer(question, 1)).toEqual([]);
      expect(validateAnswer(question, 3)).toEqual([]);
      expect(validateAnswer(question, 5)).toEqual([]);
    });

    it('rechaza valores fuera del rango', () => {
      expect(validateAnswer(question, 0)).toEqual([
        { questionId: 'rating', code: 'outOfRange', params: { min: 1, max: 5 } },
      ]);
      expect(codes(validateAnswer(question, 6))).toEqual(['outOfRange']);
    });

    it('rechaza valores que no caen en un paso de la escala', () => {
      expect(validateAnswer(question, 2.5)).toEqual([
        { questionId: 'rating', code: 'invalidStep', params: { step: 1 } },
      ]);
    });

    it('calcula los pasos a partir del mínimo', () => {
      const odd = aScaleQuestion('q', { min: 1, max: 9, step: 2 });

      expect(validateAnswer(odd, 3)).toEqual([]);
      expect(codes(validateAnswer(odd, 4))).toEqual(['invalidStep']);
    });

    it('tolera errores de punto flotante en pasos decimales', () => {
      const decimal = aScaleQuestion('q', { min: 0, max: 1, step: 0.1 });

      expect(validateAnswer(decimal, 0.3)).toEqual([]);
      expect(validateAnswer(decimal, 0.7)).toEqual([]);
      expect(codes(validateAnswer(decimal, 0.35))).toEqual(['invalidStep']);
    });

    it('admite rangos negativos', () => {
      const negative = aScaleQuestion('q', { min: -5, max: 5, step: 1 });

      expect(validateAnswer(negative, -5)).toEqual([]);
      expect(codes(validateAnswer(negative, -6))).toEqual(['outOfRange']);
    });
  });

  describe('fecha', () => {
    const question = aDateQuestion('birthday', { minDate: '1900-01-01', maxDate: '2026-12-31' });

    it('acepta una fecha ISO válida dentro del rango, incluidos los extremos', () => {
      expect(validateAnswer(question, '2000-06-15')).toEqual([]);
      expect(validateAnswer(question, '1900-01-01')).toEqual([]);
      expect(validateAnswer(question, '2026-12-31')).toEqual([]);
    });

    it('acepta el 29 de febrero en años bisiestos', () => {
      expect(validateAnswer(question, '2024-02-29')).toEqual([]);
      expect(validateAnswer(question, '2000-02-29')).toEqual([]);
    });

    it.each([
      ['formato distinto a YYYY-MM-DD', '15/06/2000'],
      ['con hora', '2000-06-15T10:00:00Z'],
      ['sin ceros a la izquierda', '2000-6-15'],
      ['mes inexistente', '2000-13-01'],
      ['día inexistente', '2026-02-30'],
      ['29 de febrero en año no bisiesto', '2025-02-29'],
      ['29 de febrero en año secular no bisiesto', '1900-02-29'],
      ['día cero', '2000-06-00'],
      ['texto cualquiera', 'mañana'],
    ])('rechaza %s (%s) con invalidDate', (_case, value) => {
      expect(validateAnswer(question, value)).toEqual([
        { questionId: 'birthday', code: 'invalidDate' },
      ]);
    });

    it('rechaza fechas fuera del rango configurado', () => {
      expect(validateAnswer(question, '1899-12-31')).toEqual([
        {
          questionId: 'birthday',
          code: 'dateOutOfRange',
          params: { minDate: '1900-01-01', maxDate: '2026-12-31' },
        },
      ]);
      expect(codes(validateAnswer(question, '2027-01-01'))).toEqual(['dateOutOfRange']);
    });

    it('admite rangos abiertos por un solo extremo', () => {
      const onlyMin = aDateQuestion('q', { minDate: '2026-01-01' });

      expect(validateAnswer(onlyMin, '2999-01-01')).toEqual([]);
      expect(codes(validateAnswer(onlyMin, '2025-12-31'))).toEqual(['dateOutOfRange']);
    });
  });

  it('no modifica la pregunta ni el valor', () => {
    const question = deepFreeze(aMultipleChoiceQuestion('q', ['a', 'b'], { maxSelections: 1 }));
    const value = deepFreeze(['b', 'a']);

    expect(() => validateAnswer(question, value)).not.toThrow();
  });
});
