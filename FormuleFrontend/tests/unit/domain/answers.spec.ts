import { describe, expect, it } from 'vitest';

import { isAnswered } from '@/domain';
import {
  aDateQuestion,
  aMultipleChoiceQuestion,
  aScaleQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
} from '../helpers/builders';

describe('isAnswered', () => {
  describe('en cualquier tipo de pregunta', () => {
    it.each([
      ['text', aTextQuestion('q')],
      ['singleChoice', aSingleChoiceQuestion('q')],
      ['multipleChoice', aMultipleChoiceQuestion('q')],
      ['scale', aScaleQuestion('q')],
      ['date', aDateQuestion('q')],
    ])('%s: undefined y null no cuentan como respuesta', (_type, question) => {
      expect(isAnswered(question, undefined)).toBe(false);
      expect(isAnswered(question, null)).toBe(false);
    });
  });

  describe('texto', () => {
    const question = aTextQuestion('q');

    it('un texto con contenido cuenta como respuesta', () => {
      expect(isAnswered(question, 'Hola')).toBe(true);
    });

    it('un texto vacío o con solo espacios no cuenta como respuesta', () => {
      expect(isAnswered(question, '')).toBe(false);
      expect(isAnswered(question, '   \n\t ')).toBe(false);
    });

    it('un valor que no es texto no cuenta como respuesta', () => {
      expect(isAnswered(question, 42)).toBe(false);
      expect(isAnswered(question, ['Hola'])).toBe(false);
    });
  });

  describe('selección única', () => {
    const question = aSingleChoiceQuestion('q', ['a', 'b']);

    it('un id de opción cuenta como respuesta', () => {
      expect(isAnswered(question, 'a')).toBe(true);
    });

    it('una cadena vacía o un valor que no es texto no cuenta como respuesta', () => {
      expect(isAnswered(question, '')).toBe(false);
      expect(isAnswered(question, ['a'])).toBe(false);
    });
  });

  describe('selección múltiple', () => {
    const question = aMultipleChoiceQuestion('q', ['a', 'b']);

    it('una lista con al menos una opción cuenta como respuesta', () => {
      expect(isAnswered(question, ['a'])).toBe(true);
    });

    it('una lista vacía no cuenta como respuesta', () => {
      expect(isAnswered(question, [])).toBe(false);
    });

    it('un valor que no es lista no cuenta como respuesta', () => {
      expect(isAnswered(question, 'a')).toBe(false);
    });
  });

  describe('escala', () => {
    const question = aScaleQuestion('q', { min: 0, max: 10 });

    it('cualquier número finito cuenta como respuesta, incluido el cero', () => {
      expect(isAnswered(question, 0)).toBe(true);
      expect(isAnswered(question, 7)).toBe(true);
    });

    it('NaN, infinito o un texto no cuentan como respuesta', () => {
      expect(isAnswered(question, Number.NaN)).toBe(false);
      expect(isAnswered(question, Number.POSITIVE_INFINITY)).toBe(false);
      expect(isAnswered(question, '7')).toBe(false);
    });
  });

  describe('fecha', () => {
    const question = aDateQuestion('q');

    it('una cadena de fecha cuenta como respuesta', () => {
      expect(isAnswered(question, '2026-12-11')).toBe(true);
    });

    it('una cadena vacía o un valor que no es texto no cuenta como respuesta', () => {
      expect(isAnswered(question, '')).toBe(false);
      expect(isAnswered(question, 20261211)).toBe(false);
    });
  });
});
