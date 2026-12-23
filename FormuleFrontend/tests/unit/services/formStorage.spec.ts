import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FORM_KEY_PREFIX, readAllForms, readForm, writeForm } from '@/services/formStorage';
import { aForm, aTextQuestion } from '../helpers/builders';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('formStorage', () => {
  it('lee lo que se guardó', () => {
    const form = aForm([aTextQuestion('q')], { id: 'f1' });

    writeForm(form);

    expect(readForm('f1')).toEqual(form);
  });

  it('guarda cada formulario en su propia clave', () => {
    writeForm(aForm([], { id: 'f1' }));
    writeForm(aForm([], { id: 'f2' }));

    expect(Object.keys(localStorage).sort()).toEqual([
      `${FORM_KEY_PREFIX}f1`,
      `${FORM_KEY_PREFIX}f2`,
    ]);
  });

  it('reemplaza la versión anterior del mismo formulario', () => {
    writeForm(aForm([], { id: 'f1', title: 'Antes' }));
    writeForm(aForm([], { id: 'f1', title: 'Después' }));

    expect(readAllForms().map((form) => form.title)).toEqual(['Después']);
  });

  it('devuelve null si el formulario no existe', () => {
    expect(readForm('nada')).toBeNull();
  });

  it.each([
    ['JSON inválido', '{'],
    ['un valor que no es un formulario', '"hola"'],
    ['null', 'null'],
    ['un formulario sin preguntas definidas', '{"id":"malo","title":"","status":"draft"}'],
    ['un id distinto al de la clave', '{"id":"x","title":"","status":"draft","questions":[]}'],
  ])('ignora una entrada dañada: %s', (_name, raw) => {
    localStorage.setItem(`${FORM_KEY_PREFIX}malo`, raw);
    writeForm(aForm([], { id: 'f1' }));

    expect(readForm('malo')).toBeNull();
    expect(readAllForms().map((form) => form.id)).toEqual(['f1']);
  });

  it('ignora las claves de otras aplicaciones', () => {
    localStorage.setItem('otra', JSON.stringify(aForm([], { id: 'otra' })));

    expect(readAllForms()).toEqual([]);
  });

  it('propaga el error si el navegador no puede guardar', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Sin espacio', 'QuotaExceededError');
    });

    expect(() => writeForm(aForm([]))).toThrow('Sin espacio');
  });
});
