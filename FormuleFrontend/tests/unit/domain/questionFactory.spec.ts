import { describe, expect, it } from 'vitest';

import {
  createForm,
  createOption,
  createQuestion,
  validateFormDefinition,
  type QuestionType,
} from '@/domain';
import { sequentialIds } from '../helpers/builders';

const TYPES: QuestionType[] = ['text', 'singleChoice', 'multipleChoice', 'scale', 'date'];

describe('createForm', () => {
  it('crea un borrador vacío con el id generado', () => {
    expect(createForm(sequentialIds())).toEqual({
      id: 'id-1',
      title: '',
      status: 'draft',
      questions: [],
    });
  });
});

describe('createQuestion', () => {
  it.each(TYPES)('crea una pregunta de tipo %s, obligatoria, sin enunciado y sin regla', (type) => {
    const question = createQuestion(type, sequentialIds());

    expect(question).toMatchObject({ id: 'id-1', type, text: '', required: true });
    expect(question.visibility).toBeUndefined();
  });

  it.each(['singleChoice', 'multipleChoice'] as const)(
    'una pregunta de tipo %s empieza con dos opciones vacías con ids distintos',
    (type) => {
      expect(createQuestion(type, sequentialIds())).toMatchObject({
        options: [
          { id: 'id-2', text: '', order: 1 },
          { id: 'id-3', text: '', order: 2 },
        ],
      });
    },
  );

  it('la escala va de 1 a 5 de uno en uno', () => {
    expect(createQuestion('scale', sequentialIds())).toMatchObject({ min: 1, max: 5, step: 1 });
  });

  it.each(TYPES)('a una pregunta nueva de tipo %s solo le faltan textos', (type) => {
    const newId = sequentialIds();
    const form = { ...createForm(newId), questions: [createQuestion(type, newId)] };

    const codes = new Set(validateFormDefinition(form).map((error) => error.code));

    expect([...codes].filter((code) => !code.startsWith('empty'))).toEqual([]);
  });
});

describe('createOption', () => {
  it('crea una opción vacía con el id generado', () => {
    expect(createOption(sequentialIds())).toMatchObject({ id: 'id-1', text: '' });
  });
});
