import { describe, expect, it } from 'vitest';

import type { AnswerError, AnswerErrorCode, Question } from '@/domain';
import { errorMessage } from '@/forms/errorMessages';
import {
  aDateQuestion,
  aMultipleChoiceQuestion,
  aScaleQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
} from '../helpers/builders';

function messageFor(
  question: Question,
  code: AnswerErrorCode,
  params?: AnswerError['params'],
): string {
  const error: AnswerError = params
    ? { questionId: question.id, code, params }
    : { questionId: question.id, code };
  return errorMessage(error, question);
}

describe('errorMessage', () => {
  it('produce un mensaje para cada código de error y cada tipo de pregunta', () => {
    // `satisfies` obliga a actualizar esta lista si el dominio agrega un código nuevo.
    const codes = Object.keys({
      required: true,
      invalidType: true,
      tooShort: true,
      tooLong: true,
      invalidOption: true,
      duplicateSelection: true,
      tooFewSelections: true,
      tooManySelections: true,
      outOfRange: true,
      invalidStep: true,
      invalidDate: true,
      dateOutOfRange: true,
    } satisfies Record<AnswerErrorCode, true>) as AnswerErrorCode[];
    const questions = [
      aTextQuestion('q'),
      aSingleChoiceQuestion('q'),
      aMultipleChoiceQuestion('q'),
      aScaleQuestion('q'),
      aDateQuestion('q'),
    ];

    for (const question of questions) {
      for (const code of codes) {
        expect(messageFor(question, code).trim(), `${question.type}/${code}`).not.toBe('');
      }
    }
  });

  describe('required', () => {
    it.each([
      [aTextQuestion('q'), 'Escribe una respuesta.'],
      [aSingleChoiceQuestion('q'), 'Elige una opción.'],
      [aMultipleChoiceQuestion('q'), 'Elige al menos una opción.'],
      [aScaleQuestion('q'), 'Elige un valor de la escala.'],
      [aDateQuestion('q'), 'Indica una fecha.'],
    ])('se adapta al tipo de pregunta (%#)', (question, expected) => {
      expect(messageFor(question, 'required')).toBe(expected);
    });
  });

  describe('texto', () => {
    it('tooShort indica el mínimo de caracteres', () => {
      expect(messageFor(aTextQuestion('q'), 'tooShort', { minLength: 10 })).toBe(
        'Escribe al menos 10 caracteres.',
      );
    });

    it('tooShort usa singular con un carácter', () => {
      expect(messageFor(aTextQuestion('q'), 'tooShort', { minLength: 1 })).toBe(
        'Escribe al menos 1 carácter.',
      );
    });

    it('tooLong indica el máximo de caracteres', () => {
      expect(messageFor(aTextQuestion('q'), 'tooLong', { maxLength: 80 })).toBe(
        'Escribe como máximo 80 caracteres.',
      );
    });
  });

  describe('selección', () => {
    it('invalidOption pide elegir una opción disponible', () => {
      expect(messageFor(aSingleChoiceQuestion('q'), 'invalidOption', { optionId: 'x' })).toBe(
        'Elige una de las opciones disponibles.',
      );
    });

    it('duplicateSelection explica que cada opción se elige una vez', () => {
      expect(
        messageFor(aMultipleChoiceQuestion('q'), 'duplicateSelection', { optionId: 'a' }),
      ).toBe('Cada opción puede elegirse solo una vez.');
    });

    it('tooFewSelections indica el mínimo, en plural y en singular', () => {
      const question = aMultipleChoiceQuestion('q');

      expect(messageFor(question, 'tooFewSelections', { minSelections: 2 })).toBe(
        'Elige al menos 2 opciones.',
      );
      expect(messageFor(question, 'tooFewSelections', { minSelections: 1 })).toBe(
        'Elige al menos 1 opción.',
      );
    });

    it('tooManySelections indica el máximo, en plural y en singular', () => {
      const question = aMultipleChoiceQuestion('q');

      expect(messageFor(question, 'tooManySelections', { maxSelections: 3 })).toBe(
        'Elige como máximo 3 opciones.',
      );
      expect(messageFor(question, 'tooManySelections', { maxSelections: 1 })).toBe(
        'Elige como máximo 1 opción.',
      );
    });
  });

  describe('escala', () => {
    it('outOfRange indica el rango de la escala', () => {
      expect(messageFor(aScaleQuestion('q'), 'outOfRange', { min: 1, max: 5 })).toBe(
        'Elige un valor entre 1 y 5.',
      );
    });

    it('invalidStep indica el paso de la escala', () => {
      expect(messageFor(aScaleQuestion('q', { step: 5 }), 'invalidStep', { step: 5 })).toBe(
        'Elige un valor en saltos de 5.',
      );
    });
  });

  describe('fecha', () => {
    it('invalidDate pide una fecha válida', () => {
      expect(messageFor(aDateQuestion('q'), 'invalidDate')).toBe('Escribe una fecha válida.');
    });

    it('dateOutOfRange con ambos límites indica el rango con fechas legibles', () => {
      const message = messageFor(aDateQuestion('q'), 'dateOutOfRange', {
        minDate: '2027-01-15',
        maxDate: '2027-03-31',
      });

      expect(message).toBe(
        'Elige una fecha entre el 15 de enero de 2027 y el 31 de marzo de 2027.',
      );
    });

    it('dateOutOfRange solo con mínimo', () => {
      expect(messageFor(aDateQuestion('q'), 'dateOutOfRange', { minDate: '2027-01-01' })).toBe(
        'Elige una fecha a partir del 1 de enero de 2027.',
      );
    });

    it('dateOutOfRange solo con máximo', () => {
      expect(messageFor(aDateQuestion('q'), 'dateOutOfRange', { maxDate: '2027-12-31' })).toBe(
        'Elige una fecha hasta el 31 de diciembre de 2027.',
      );
    });
  });

  it('invalidType da un mensaje genérico', () => {
    expect(messageFor(aTextQuestion('q'), 'invalidType')).toBe(
      'La respuesta no tiene un formato válido.',
    );
  });
});
