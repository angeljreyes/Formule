import { describe, expect, it } from 'vitest';

import {
  OPERATORS_BY_TYPE,
  changeOperator,
  createComparison,
  fromFlatRule,
  operatorArity,
  toFlatRule,
  type Comparison,
} from '@/domain';
import {
  aDateQuestion,
  aMultipleChoiceQuestion,
  aScaleQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
  and,
  cmp,
  deepFreeze,
  hideIf,
  or,
  showIf,
} from '../helpers/builders';

const a = cmp('a', 'isAnswered');
const b = cmp('b', 'equals', 'hola');

describe('toFlatRule', () => {
  it('aplana un grupo de comparaciones', () => {
    expect(toFlatRule(deepFreeze(hideIf(or(a, b))))).toEqual({
      action: 'hide',
      logic: 'or',
      comparisons: [a, b],
    });
  });

  it('trata una comparación suelta como un grupo «todas» de un elemento', () => {
    expect(toFlatRule(deepFreeze(showIf(a)))).toEqual({
      action: 'show',
      logic: 'and',
      comparisons: [a],
    });
  });

  it('devuelve undefined si hay grupos anidados', () => {
    expect(toFlatRule(deepFreeze(showIf(and(a, or(b)))))).toBeUndefined();
  });
});

describe('fromFlatRule', () => {
  it('conserva la lógica aunque haya una sola comparación', () => {
    expect(fromFlatRule({ action: 'show', logic: 'or', comparisons: [a] })).toEqual(showIf(or(a)));
  });

  it('es la inversa de toFlatRule', () => {
    const rule = deepFreeze(hideIf(and(a, b)));

    expect(fromFlatRule(toFlatRule(rule)!)).toEqual(rule);
  });

  it('sin comparaciones no hay regla', () => {
    expect(fromFlatRule({ action: 'show', logic: 'and', comparisons: [] })).toBeUndefined();
  });
});

describe('operatorArity', () => {
  it.each(['isAnswered', 'isNotAnswered'] as const)('%s no necesita valor', (operator) => {
    expect(operatorArity(operator)).toBe('none');
  });

  it.each(['in', 'notIn', 'includesAny', 'includesAll'] as const)(
    '%s necesita una lista',
    (operator) => {
      expect(operatorArity(operator)).toBe('list');
    },
  );

  it.each(['equals', 'notEquals', 'contains', 'includes', 'greaterThan', 'onOrBefore'] as const)(
    '%s necesita un solo valor',
    (operator) => {
      expect(operatorArity(operator)).toBe('single');
    },
  );
});

describe('createComparison', () => {
  it.each([
    [aTextQuestion('q'), 'equals'],
    [aSingleChoiceQuestion('q'), 'equals'],
    [aMultipleChoiceQuestion('q'), 'includes'],
    [aScaleQuestion('q'), 'equals'],
    [aDateQuestion('q'), 'equals'],
  ] as const)('usa un operador válido para el tipo y no fija el valor (%#)', (source, operator) => {
    expect(createComparison(source)).toEqual({ kind: 'comparison', questionId: 'q', operator });
    expect(OPERATORS_BY_TYPE[source.type]).toContain(operator);
  });
});

describe('changeOperator', () => {
  it.each<[string, Comparison, Comparison]>([
    ['conserva un valor suelto', cmp('q', 'equals', 'a'), cmp('q', 'notEquals', 'a')],
    ['conserva una lista', cmp('q', 'in', ['a', 'b']), cmp('q', 'notIn', ['a', 'b'])],
    ['convierte un valor en lista', cmp('q', 'includes', 'a'), cmp('q', 'includesAll', ['a'])],
    ['toma el primero de una lista', cmp('q', 'in', ['a', 'b']), cmp('q', 'equals', 'a')],
    ['descarta un valor que ya no hace falta', cmp('q', 'equals', 'a'), cmp('q', 'isAnswered')],
    ['deja sin valor una condición que no lo tenía', cmp('q', 'isAnswered'), cmp('q', 'equals')],
  ])('%s', (_name, before, after) => {
    // `toStrictEqual` exige que `value` no exista, en vez de quedar como `undefined`.
    expect(changeOperator(deepFreeze(before), after.operator)).toStrictEqual(after);
  });
});
