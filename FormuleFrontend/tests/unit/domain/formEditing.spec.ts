import { describe, expect, it } from 'vitest';

import {
  convertChoiceQuestion,
  dependentQuestions,
  insertOption,
  insertQuestion,
  moveQuestion,
  removeOption,
  removeQuestion,
  updateQuestion,
  validateFormDefinition,
  type ComparisonValue,
  type Form,
  type Operator,
  type Question,
} from '@/domain';
import {
  aForm,
  aMultipleChoiceQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
  and,
  cmp,
  deepFreeze,
  or,
  showIf,
} from '../helpers/builders';

/** Ids de las preguntas según `order`, comprobando de paso que la numeración sea 1..n. */
function orderedIds(form: Form): string[] {
  const sorted = [...form.questions].sort((a, b) => a.order - b.order);
  expect(sorted.map((q) => q.order)).toEqual(sorted.map((_, index) => index + 1));
  return sorted.map((q) => q.id);
}

function questionOf(form: Form, id: string): Question {
  const question = form.questions.find((candidate) => candidate.id === id);
  if (!question) throw new Error(`No existe la pregunta ${id}`);
  return question;
}

function optionIds(form: Form, id: string): string[] {
  const question = questionOf(form, id);
  if (!('options' in question)) throw new Error(`La pregunta ${id} no tiene opciones`);
  return question.options.map((option) => option.id);
}

const threeQuestions = () =>
  deepFreeze(aForm([aTextQuestion('a'), aTextQuestion('b'), aTextQuestion('c')]));

describe('insertQuestion', () => {
  it.each([
    [0, ['x', 'a', 'b', 'c']],
    [1, ['a', 'x', 'b', 'c']],
    [3, ['a', 'b', 'c', 'x']],
  ])('inserta en la posición %i y renumera', (index, expected) => {
    expect(orderedIds(insertQuestion(threeQuestions(), aTextQuestion('x'), index))).toEqual(
      expected,
    );
  });

  it('limita la posición al rango válido', () => {
    expect(orderedIds(insertQuestion(threeQuestions(), aTextQuestion('x'), 99)).at(-1)).toBe('x');
    expect(orderedIds(insertQuestion(threeQuestions(), aTextQuestion('x'), -5)).at(0)).toBe('x');
  });

  it('usa el `order` y no la posición en el arreglo', () => {
    const form = threeQuestions();
    const shuffled = deepFreeze({ ...form, questions: [...form.questions].reverse() });

    expect(orderedIds(insertQuestion(shuffled, aTextQuestion('x'), 1))).toEqual([
      'a',
      'x',
      'b',
      'c',
    ]);
  });
});

describe('updateQuestion', () => {
  it('reemplaza la pregunta con el mismo id', () => {
    const form = updateQuestion(threeQuestions(), aTextQuestion('b', { text: 'Nuevo', order: 2 }));

    expect(questionOf(form, 'b').text).toBe('Nuevo');
    expect(questionOf(form, 'a').text).toBe('Pregunta a');
  });

  it('conserva la posición aunque `order` venga distinto', () => {
    const form = updateQuestion(threeQuestions(), aTextQuestion('b', { order: 9 }));

    expect(orderedIds(form)).toEqual(['a', 'b', 'c']);
  });

  it('devuelve el mismo formulario si la pregunta no existe', () => {
    const form = threeQuestions();

    expect(updateQuestion(form, aTextQuestion('x'))).toBe(form);
  });
});

describe('moveQuestion', () => {
  it.each([
    ['a', 2, ['b', 'c', 'a']],
    ['c', 0, ['c', 'a', 'b']],
    ['b', 2, ['a', 'c', 'b']],
    ['a', 99, ['b', 'c', 'a']],
    ['c', -1, ['c', 'a', 'b']],
  ])('mueve %s a la posición %i', (id, toIndex, expected) => {
    expect(orderedIds(moveQuestion(threeQuestions(), id, toIndex))).toEqual(expected);
  });

  it('devuelve el mismo formulario si nada cambia', () => {
    const form = threeQuestions();

    expect(moveQuestion(form, 'b', 1)).toBe(form);
    expect(moveQuestion(form, 'x', 0)).toBe(form);
  });

  it('conserva una regla que queda apuntando a una pregunta posterior, y la validación la marca', () => {
    const rule = showIf(cmp('a', 'isAnswered'));
    const form = deepFreeze(aForm([aTextQuestion('a'), aTextQuestion('b', { visibility: rule })]));

    const moved = moveQuestion(form, 'b', 0);

    expect(questionOf(moved, 'b').visibility).toEqual(rule);
    expect(validateFormDefinition(moved)).toEqual([
      { code: 'ruleForwardReference', questionId: 'b', sourceQuestionId: 'a' },
    ]);
  });
});

describe('removeQuestion', () => {
  function removeA(visibility: Question['visibility']) {
    const form = deepFreeze(
      aForm([aTextQuestion('a'), aTextQuestion('b'), aTextQuestion('c', { visibility })]),
    );
    return removeQuestion(form, 'a');
  }

  it('elimina la pregunta y renumera', () => {
    expect(orderedIds(removeQuestion(threeQuestions(), 'b'))).toEqual(['a', 'c']);
  });

  it('devuelve el mismo formulario si la pregunta no existe', () => {
    const form = threeQuestions();

    expect(removeQuestion(form, 'x')).toBe(form);
  });

  it('elimina la regla que solo dependía de ella', () => {
    expect(questionOf(removeA(showIf(cmp('a', 'isAnswered'))), 'c')).not.toHaveProperty(
      'visibility',
    );
  });

  it('quita solo las condiciones que dependen de ella', () => {
    const form = removeA(showIf(or(cmp('a', 'isAnswered'), cmp('b', 'isAnswered'))));

    expect(questionOf(form, 'c').visibility).toEqual(showIf(or(cmp('b', 'isAnswered'))));
  });

  it('elimina los grupos anidados que quedan vacíos', () => {
    const form = removeA(showIf(or(and(cmp('a', 'isAnswered')), cmp('b', 'isAnswered'))));

    expect(questionOf(form, 'c').visibility).toEqual(showIf(or(cmp('b', 'isAnswered'))));
  });

  it('elimina la regla si todos sus grupos quedan vacíos', () => {
    const form = removeA(showIf(or(and(cmp('a', 'isAnswered')), cmp('a', 'isNotAnswered'))));

    expect(questionOf(form, 'c')).not.toHaveProperty('visibility');
  });
});

describe('dependentQuestions', () => {
  it('devuelve en orden las preguntas con reglas que la usan, también en grupos anidados', () => {
    const form = deepFreeze(
      aForm([
        aTextQuestion('a'),
        aTextQuestion('b', { visibility: showIf(and(or(cmp('a', 'isAnswered')))) }),
        aTextQuestion('c', { visibility: showIf(cmp('b', 'isAnswered')) }),
        aTextQuestion('d', { visibility: showIf(cmp('a', 'isAnswered')) }),
      ]),
    );

    expect(dependentQuestions(form, 'a').map((q) => q.id)).toEqual(['b', 'd']);
    expect(dependentQuestions(form, 'd')).toEqual([]);
  });
});

describe('insertOption', () => {
  const form = deepFreeze(aForm([aSingleChoiceQuestion('q', ['a', 'b']), aTextQuestion('t')]));
  const option = { id: 'x', text: '', order: 1 };

  it.each([
    [0, ['x', 'a', 'b']],
    [1, ['a', 'x', 'b']],
    [99, ['a', 'b', 'x']],
  ])('inserta en la posición %i y renumera', (index, expected) => {
    const updated = insertOption(form, 'q', option, index);

    expect(optionIds(updated, 'q')).toEqual(expected);
    expect(questionOf(updated, 'q')).toMatchObject({
      options: [{ order: 1 }, { order: 2 }, { order: 3 }],
    });
  });

  it('devuelve el mismo formulario si la pregunta no existe o no tiene opciones', () => {
    expect(insertOption(form, 'x', option, 0)).toBe(form);
    expect(insertOption(form, 't', option, 0)).toBe(form);
  });
});

describe('removeOption', () => {
  function removeOptionA(source: Question, operator: Operator, value: ComparisonValue) {
    const form = deepFreeze(
      aForm([
        source,
        aTextQuestion('target', { visibility: showIf(and(cmp('q', operator, value))) }),
      ]),
    );
    return removeOption(form, 'q', 'a');
  }

  it('elimina la opción y renumera las demás', () => {
    const form = removeOptionA(aSingleChoiceQuestion('q'), 'equals', 'b');

    expect(questionOf(form, 'q')).toMatchObject({
      options: [
        { id: 'b', order: 1 },
        { id: 'c', order: 2 },
      ],
    });
  });

  it('no toca las condiciones que usan otras opciones', () => {
    const form = removeOptionA(aSingleChoiceQuestion('q'), 'equals', 'b');

    expect(questionOf(form, 'target').visibility).toEqual(showIf(and(cmp('q', 'equals', 'b'))));
  });

  it('quita la opción de las listas', () => {
    const form = removeOptionA(aMultipleChoiceQuestion('q'), 'includesAny', ['a', 'b']);

    expect(questionOf(form, 'target').visibility).toEqual(
      showIf(and(cmp('q', 'includesAny', ['b']))),
    );
  });

  it.each([
    ['equals', 'a'],
    ['in', ['a']],
  ] as const)('deja sin valor la condición %s que solo usaba esa opción', (operator, value) => {
    const form = removeOptionA(aSingleChoiceQuestion('q'), operator, value);

    expect(questionOf(form, 'target').visibility).toEqual(showIf(and(cmp('q', operator))));
    expect(validateFormDefinition(form).map((error) => error.code)).toEqual(['ruleMissingValue']);
  });

  it('no confunde el id de la opción con el valor de una condición sobre otra pregunta', () => {
    const rule = showIf(cmp('t', 'equals', 'a'));
    const form = deepFreeze(
      aForm([
        aSingleChoiceQuestion('q'),
        aTextQuestion('t'),
        aTextQuestion('target', { visibility: rule }),
      ]),
    );

    expect(questionOf(removeOption(form, 'q', 'a'), 'target').visibility).toEqual(rule);
  });

  it('devuelve el mismo formulario si la opción no existe', () => {
    const form = deepFreeze(aForm([aSingleChoiceQuestion('q')]));

    expect(removeOption(form, 'q', 'x')).toBe(form);
  });
});

describe('convertChoiceQuestion', () => {
  it('conserva enunciado, opciones, obligatoriedad y regla', () => {
    const shared = {
      text: '¿Cuál?',
      description: 'Ayuda',
      required: true,
      visibility: showIf(cmp('t', 'isAnswered')),
    };
    const form = deepFreeze(
      aForm([aTextQuestion('t'), aSingleChoiceQuestion('q', ['a', 'b'], shared)]),
    );

    const converted = convertChoiceQuestion(form, 'q', 'multipleChoice');

    expect(questionOf(converted, 'q')).toEqual(
      aMultipleChoiceQuestion('q', ['a', 'b'], { ...shared, order: 2 }),
    );
    expect(convertChoiceQuestion(converted, 'q', 'singleChoice')).toEqual(form);
  });

  it('al pasar a selección única descarta los límites de selecciones', () => {
    const form = deepFreeze(
      aForm([aMultipleChoiceQuestion('q', ['a', 'b'], { minSelections: 1, maxSelections: 2 })]),
    );

    const question = questionOf(convertChoiceQuestion(form, 'q', 'singleChoice'), 'q');

    expect(question).not.toHaveProperty('minSelections');
    expect(question).not.toHaveProperty('maxSelections');
  });

  const pairs = [
    ['equals', 'includes', 'a'],
    ['notEquals', 'notIncludes', 'a'],
    ['in', 'includesAny', ['a', 'b']],
    ['isAnswered', 'isAnswered', undefined],
    ['isNotAnswered', 'isNotAnswered', undefined],
  ] as const;

  it.each(pairs)('traduce %s a %s, y al revés', (single, multiple, value) => {
    const target = (operator: Operator) =>
      aTextQuestion('target', { visibility: showIf(or(and(cmp('q', operator, value)))) });
    const singleForm = deepFreeze(aForm([aSingleChoiceQuestion('q'), target(single)]));
    const multipleForm = deepFreeze(aForm([aMultipleChoiceQuestion('q'), target(multiple)]));

    expect(convertChoiceQuestion(singleForm, 'q', 'multipleChoice')).toEqual(multipleForm);
    expect(convertChoiceQuestion(multipleForm, 'q', 'singleChoice')).toEqual(singleForm);
  });

  it.each([
    [aSingleChoiceQuestion('q'), 'multipleChoice', 'notIn'],
    [aMultipleChoiceQuestion('q'), 'singleChoice', 'includesAll'],
  ] as const)('conserva los operadores sin equivalente y la validación los marca', (q, to, op) => {
    const rule = showIf(cmp('q', op, ['a', 'b']));
    const form = deepFreeze(aForm([q, aTextQuestion('target', { visibility: rule })]));

    const converted = convertChoiceQuestion(form, 'q', to);

    expect(questionOf(converted, 'target').visibility).toEqual(rule);
    expect(validateFormDefinition(converted).map((error) => error.code)).toEqual([
      'ruleIncompatibleOperator',
    ]);
  });

  it('no traduce las condiciones sobre otras preguntas', () => {
    const rule = showIf(cmp('other', 'equals', 'a'));
    const form = deepFreeze(
      aForm([
        aSingleChoiceQuestion('q'),
        aSingleChoiceQuestion('other'),
        aTextQuestion('target', { visibility: rule }),
      ]),
    );

    const converted = convertChoiceQuestion(form, 'q', 'multipleChoice');

    expect(questionOf(converted, 'target').visibility).toEqual(rule);
  });

  it('devuelve el mismo formulario si ya es de ese tipo o no es de opciones', () => {
    const form = deepFreeze(aForm([aSingleChoiceQuestion('q'), aTextQuestion('t')]));

    expect(convertChoiceQuestion(form, 'q', 'singleChoice')).toBe(form);
    expect(convertChoiceQuestion(form, 't', 'singleChoice')).toBe(form);
    expect(convertChoiceQuestion(form, 'x', 'singleChoice')).toBe(form);
  });
});
