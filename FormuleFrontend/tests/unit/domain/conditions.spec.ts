import { describe, expect, it } from 'vitest';

import {
  OPERATORS_BY_TYPE,
  evaluateCondition,
  type Answers,
  type Condition,
  type ConditionContext,
  type Operator,
  type Question,
} from '@/domain';
import {
  aDateQuestion,
  aForm,
  aMultipleChoiceQuestion,
  aScaleQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
  and,
  cmp,
  deepFreeze,
  or,
} from '../helpers/builders';

const questions: Question[] = [
  aTextQuestion('name'),
  aSingleChoiceQuestion('country', ['cl', 'ar', 'pe']),
  aMultipleChoiceQuestion('pets', ['dog', 'cat', 'fish']),
  aScaleQuestion('satisfaction', { min: 1, max: 10 }),
  aDateQuestion('birthday'),
];
const form = aForm(questions);

function evaluate(
  condition: Condition,
  answers: Answers,
  visibility?: ConditionContext['visibility'],
): boolean {
  return evaluateCondition(condition, { form, answers, visibility });
}

describe('OPERATORS_BY_TYPE', () => {
  it('todos los tipos de pregunta admiten isAnswered e isNotAnswered', () => {
    for (const operators of Object.values(OPERATORS_BY_TYPE)) {
      expect(operators).toContain('isAnswered');
      expect(operators).toContain('isNotAnswered');
    }
  });

  it('define operadores para los cinco tipos de pregunta', () => {
    expect(Object.keys(OPERATORS_BY_TYPE).sort()).toEqual(
      ['date', 'multipleChoice', 'scale', 'singleChoice', 'text'].sort(),
    );
  });
});

describe('evaluateCondition', () => {
  describe('isAnswered / isNotAnswered', () => {
    it('isAnswered se cumple cuando la pregunta de origen tiene respuesta', () => {
      expect(evaluate(cmp('name', 'isAnswered'), { name: 'Ana' })).toBe(true);
      expect(evaluate(cmp('name', 'isAnswered'), {})).toBe(false);
    });

    it('isNotAnswered se cumple cuando la pregunta de origen no tiene respuesta', () => {
      expect(evaluate(cmp('name', 'isNotAnswered'), {})).toBe(true);
      expect(evaluate(cmp('name', 'isNotAnswered'), { name: 'Ana' })).toBe(false);
    });

    it('respuestas vacías cuentan como sin respuesta', () => {
      expect(evaluate(cmp('name', 'isAnswered'), { name: '   ' })).toBe(false);
      expect(evaluate(cmp('pets', 'isAnswered'), { pets: [] })).toBe(false);
    });

    it('el cero es una respuesta válida en una escala', () => {
      const zeroScale = aForm([aScaleQuestion('s', { min: 0, max: 10 })]);
      expect(
        evaluateCondition(cmp('s', 'isAnswered'), { form: zeroScale, answers: { s: 0 } }),
      ).toBe(true);
    });
  });

  describe('pregunta de origen sin respuesta, oculta o inexistente', () => {
    const allButNotAnswered: [string, Condition][] = [
      ['text equals', cmp('name', 'equals', 'Ana')],
      ['text notEquals', cmp('name', 'notEquals', 'Ana')],
      ['text contains', cmp('name', 'contains', 'a')],
      ['text notContains', cmp('name', 'notContains', 'z')],
      ['singleChoice notEquals', cmp('country', 'notEquals', 'cl')],
      ['singleChoice notIn', cmp('country', 'notIn', ['cl'])],
      ['multipleChoice notIncludes', cmp('pets', 'notIncludes', 'dog')],
      ['scale lessThan', cmp('satisfaction', 'lessThan', 100)],
      ['date before', cmp('birthday', 'before', '9999-12-31')],
      ['isAnswered', cmp('name', 'isAnswered')],
    ];

    it.each(allButNotAnswered)(
      'sin respuesta: %s es falso (incluso los operadores negativos)',
      (_name, condition) => {
        expect(evaluate(condition, {})).toBe(false);
      },
    );

    it('con la pregunta de origen oculta, su respuesta se ignora', () => {
      const answers = { name: 'Ana', country: 'cl' };
      const visibility = { name: false, country: false };

      expect(evaluate(cmp('name', 'equals', 'Ana'), answers, visibility)).toBe(false);
      expect(evaluate(cmp('name', 'isAnswered'), answers, visibility)).toBe(false);
      expect(evaluate(cmp('name', 'isNotAnswered'), answers, visibility)).toBe(true);
      expect(evaluate(cmp('country', 'notEquals', 'ar'), answers, visibility)).toBe(false);
    });

    it('una pregunta marcada como visible o ausente del mapa de visibilidad se evalúa normalmente', () => {
      expect(evaluate(cmp('name', 'equals', 'Ana'), { name: 'Ana' }, { name: true })).toBe(true);
      expect(evaluate(cmp('name', 'equals', 'Ana'), { name: 'Ana' }, { country: false })).toBe(
        true,
      );
    });

    it('una referencia a una pregunta inexistente se trata como sin respuesta', () => {
      const answers = { ghost: 'boo' } as Answers;

      expect(evaluate(cmp('ghost', 'equals', 'boo'), answers)).toBe(false);
      expect(evaluate(cmp('ghost', 'isNotAnswered'), answers)).toBe(true);
    });
  });

  describe('operador incompatible con el tipo de la pregunta de origen', () => {
    it.each<[string, Operator, string | number]>([
      ['name', 'greaterThan', 3],
      ['country', 'includes', 'cl'],
      ['satisfaction', 'contains', '5'],
      ['birthday', 'in', '2026-01-01'],
    ])('%s con %s es falso', (questionId, operator, value) => {
      const answers: Answers = {
        name: 'Ana',
        country: 'cl',
        satisfaction: 5,
        birthday: '2026-01-01',
      };
      expect(evaluate(cmp(questionId, operator, value), answers)).toBe(false);
    });
  });

  describe('texto', () => {
    it('equals compara sin distinguir mayúsculas ni espacios al inicio y al final', () => {
      expect(evaluate(cmp('name', 'equals', 'ana'), { name: '  ANA ' })).toBe(true);
      expect(evaluate(cmp('name', 'equals', ' Ana María'), { name: 'ana maría' })).toBe(true);
      expect(evaluate(cmp('name', 'equals', 'Ana'), { name: 'Anabel' })).toBe(false);
    });

    it('notEquals es la negación de equals cuando hay respuesta', () => {
      expect(evaluate(cmp('name', 'notEquals', 'ana'), { name: 'ANA' })).toBe(false);
      expect(evaluate(cmp('name', 'notEquals', 'ana'), { name: 'Pedro' })).toBe(true);
    });

    it('contains busca una subcadena sin distinguir mayúsculas', () => {
      expect(evaluate(cmp('name', 'contains', 'MAR'), { name: 'Ana María' })).toBe(true);
      expect(evaluate(cmp('name', 'contains', 'luis'), { name: 'Ana María' })).toBe(false);
    });

    it('notContains es la negación de contains cuando hay respuesta', () => {
      expect(evaluate(cmp('name', 'notContains', 'luis'), { name: 'Ana María' })).toBe(true);
      expect(evaluate(cmp('name', 'notContains', 'MAR'), { name: 'Ana María' })).toBe(false);
    });
  });

  describe('selección única', () => {
    it('equals compara el id de la opción elegida', () => {
      expect(evaluate(cmp('country', 'equals', 'cl'), { country: 'cl' })).toBe(true);
      expect(evaluate(cmp('country', 'equals', 'cl'), { country: 'ar' })).toBe(false);
    });

    it('equals distingue mayúsculas porque compara ids, no textos', () => {
      expect(evaluate(cmp('country', 'equals', 'CL'), { country: 'cl' })).toBe(false);
    });

    it('notEquals se cumple con una opción distinta', () => {
      expect(evaluate(cmp('country', 'notEquals', 'cl'), { country: 'ar' })).toBe(true);
      expect(evaluate(cmp('country', 'notEquals', 'cl'), { country: 'cl' })).toBe(false);
    });

    it('in se cumple si la opción elegida está en la lista', () => {
      expect(evaluate(cmp('country', 'in', ['cl', 'pe']), { country: 'pe' })).toBe(true);
      expect(evaluate(cmp('country', 'in', ['cl', 'pe']), { country: 'ar' })).toBe(false);
    });

    it('notIn se cumple si la opción elegida no está en la lista', () => {
      expect(evaluate(cmp('country', 'notIn', ['cl', 'pe']), { country: 'ar' })).toBe(true);
      expect(evaluate(cmp('country', 'notIn', ['cl', 'pe']), { country: 'cl' })).toBe(false);
    });
  });

  describe('selección múltiple', () => {
    const answers: Answers = { pets: ['dog', 'cat'] };

    it('includes se cumple si la opción está entre las elegidas', () => {
      expect(evaluate(cmp('pets', 'includes', 'dog'), answers)).toBe(true);
      expect(evaluate(cmp('pets', 'includes', 'fish'), answers)).toBe(false);
    });

    it('notIncludes se cumple si la opción no está entre las elegidas', () => {
      expect(evaluate(cmp('pets', 'notIncludes', 'fish'), answers)).toBe(true);
      expect(evaluate(cmp('pets', 'notIncludes', 'dog'), answers)).toBe(false);
    });

    it('includesAny se cumple si al menos una de las opciones fue elegida', () => {
      expect(evaluate(cmp('pets', 'includesAny', ['fish', 'cat']), answers)).toBe(true);
      expect(evaluate(cmp('pets', 'includesAny', ['fish']), answers)).toBe(false);
    });

    it('includesAll se cumple solo si todas las opciones fueron elegidas', () => {
      expect(evaluate(cmp('pets', 'includesAll', ['dog', 'cat']), answers)).toBe(true);
      expect(evaluate(cmp('pets', 'includesAll', ['dog', 'fish']), answers)).toBe(false);
    });

    it('una selección vacía cuenta como sin respuesta', () => {
      expect(evaluate(cmp('pets', 'notIncludes', 'dog'), { pets: [] })).toBe(false);
      expect(evaluate(cmp('pets', 'isNotAnswered'), { pets: [] })).toBe(true);
    });
  });

  describe('escala', () => {
    const answers: Answers = { satisfaction: 7 };

    it.each<[Operator, number, boolean]>([
      ['equals', 7, true],
      ['equals', 8, false],
      ['notEquals', 8, true],
      ['notEquals', 7, false],
      ['greaterThan', 6, true],
      ['greaterThan', 7, false],
      ['greaterThanOrEqual', 7, true],
      ['greaterThanOrEqual', 8, false],
      ['lessThan', 8, true],
      ['lessThan', 7, false],
      ['lessThanOrEqual', 7, true],
      ['lessThanOrEqual', 6, false],
    ])('respuesta 7 %s %d → %s', (operator, value, expected) => {
      expect(evaluate(cmp('satisfaction', operator, value), answers)).toBe(expected);
    });
  });

  describe('fecha', () => {
    const answers: Answers = { birthday: '2000-06-15' };

    it.each<[Operator, string, boolean]>([
      ['equals', '2000-06-15', true],
      ['equals', '2000-06-16', false],
      ['before', '2000-06-16', true],
      ['before', '2000-06-15', false],
      ['after', '2000-06-14', true],
      ['after', '2000-06-15', false],
      ['onOrBefore', '2000-06-15', true],
      ['onOrBefore', '2000-06-14', false],
      ['onOrAfter', '2000-06-15', true],
      ['onOrAfter', '2000-06-16', false],
    ])('respuesta 2000-06-15 %s %s → %s', (operator, value, expected) => {
      expect(evaluate(cmp('birthday', operator, value), answers)).toBe(expected);
    });

    it('compara fechas cronológicamente, también entre años y meses distintos', () => {
      expect(evaluate(cmp('birthday', 'before', '2001-01-01'), answers)).toBe(true);
      expect(evaluate(cmp('birthday', 'after', '1999-12-31'), answers)).toBe(true);
      expect(evaluate(cmp('birthday', 'before', '2000-10-01'), answers)).toBe(true);
    });
  });

  describe('grupos AND / OR', () => {
    const isAna = cmp('name', 'equals', 'Ana');
    const isChile = cmp('country', 'equals', 'cl');

    it.each<[string, Answers, boolean]>([
      ['ambas se cumplen', { name: 'Ana', country: 'cl' }, true],
      ['solo la primera se cumple', { name: 'Ana', country: 'ar' }, false],
      ['solo la segunda se cumple', { name: 'Pedro', country: 'cl' }, false],
      ['ninguna se cumple', { name: 'Pedro', country: 'ar' }, false],
    ])('AND: %s → %s', (_case, answers, expected) => {
      expect(evaluate(and(isAna, isChile), answers)).toBe(expected);
    });

    it.each<[string, Answers, boolean]>([
      ['ambas se cumplen', { name: 'Ana', country: 'cl' }, true],
      ['solo la primera se cumple', { name: 'Ana', country: 'ar' }, true],
      ['solo la segunda se cumple', { name: 'Pedro', country: 'cl' }, true],
      ['ninguna se cumple', { name: 'Pedro', country: 'ar' }, false],
    ])('OR: %s → %s', (_case, answers, expected) => {
      expect(evaluate(or(isAna, isChile), answers)).toBe(expected);
    });

    it('admite grupos anidados: name = Ana AND (country = cl OR satisfaction >= 8)', () => {
      const condition = and(isAna, or(isChile, cmp('satisfaction', 'greaterThanOrEqual', 8)));

      expect(evaluate(condition, { name: 'Ana', country: 'cl', satisfaction: 1 })).toBe(true);
      expect(evaluate(condition, { name: 'Ana', country: 'ar', satisfaction: 9 })).toBe(true);
      expect(evaluate(condition, { name: 'Ana', country: 'ar', satisfaction: 5 })).toBe(false);
      expect(evaluate(condition, { name: 'Pedro', country: 'cl', satisfaction: 9 })).toBe(false);
    });

    it('un grupo con una sola condición equivale a esa condición', () => {
      expect(evaluate(and(isAna), { name: 'Ana' })).toBe(true);
      expect(evaluate(or(isAna), { name: 'Pedro' })).toBe(false);
    });

    it('un grupo vacío sigue la convención lógica: AND vacío es verdadero, OR vacío es falso', () => {
      expect(evaluate(and(), {})).toBe(true);
      expect(evaluate(or(), {})).toBe(false);
    });
  });

  it('no modifica la condición, el formulario ni las respuestas', () => {
    const condition = deepFreeze(and(cmp('name', 'equals', 'Ana'), cmp('pets', 'includes', 'dog')));
    const frozenForm = deepFreeze(aForm(questions));
    const answers = deepFreeze({ name: 'Ana', pets: ['dog'] });

    expect(() =>
      evaluateCondition(condition, { form: frozenForm, answers, visibility: deepFreeze({}) }),
    ).not.toThrow();
  });
});
