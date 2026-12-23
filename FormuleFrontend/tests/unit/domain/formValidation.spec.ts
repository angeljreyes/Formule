import { describe, expect, it } from 'vitest';

import {
  validateFormDefinition,
  type ComparisonValue,
  type DefinitionError,
  type DefinitionErrorCode,
  type Form,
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
  options,
  or,
  showIf,
} from '../helpers/builders';

function codes(errors: DefinitionError[]): DefinitionErrorCode[] {
  return errors.map((error) => error.code);
}

/** Formulario con una pregunta de cada tipo como origen y una pregunta final con la regla. */
function formWithRule(rule: Question['visibility']): Form {
  return aForm([
    aTextQuestion('name'),
    aSingleChoiceQuestion('country', ['cl', 'ar']),
    aMultipleChoiceQuestion('pets', ['dog', 'cat']),
    aScaleQuestion('rating', { min: 1, max: 5 }),
    aDateQuestion('birthday'),
    aTextQuestion('target', { visibility: rule }),
  ]);
}

describe('validateFormDefinition', () => {
  it('un formulario bien construido no tiene errores', () => {
    const form = aForm([
      aTextQuestion('name', { required: true, minLength: 2, maxLength: 50 }),
      aSingleChoiceQuestion('country', ['cl', 'ar']),
      aMultipleChoiceQuestion('pets', ['dog', 'cat', 'fish'], {
        minSelections: 1,
        maxSelections: 2,
      }),
      aScaleQuestion('rating', { min: 0, max: 10, step: 2 }),
      aDateQuestion('birthday', { minDate: '1900-01-01', maxDate: '2026-12-31' }),
      aTextQuestion('rut', {
        visibility: showIf(
          and(
            cmp('country', 'equals', 'cl'),
            or(cmp('pets', 'includes', 'dog'), cmp('rating', 'greaterThan', 5)),
          ),
        ),
      }),
    ]);

    expect(validateFormDefinition(form)).toEqual([]);
  });

  describe('formulario', () => {
    it('rechaza un formulario sin preguntas', () => {
      expect(validateFormDefinition(aForm([]))).toEqual([{ code: 'noQuestions' }]);
    });

    it('rechaza un título vacío o en blanco', () => {
      const questions = [aTextQuestion('q1')];

      expect(codes(validateFormDefinition(aForm(questions, { title: '' })))).toEqual([
        'emptyTitle',
      ]);
      expect(codes(validateFormDefinition(aForm(questions, { title: '   ' })))).toEqual([
        'emptyTitle',
      ]);
    });

    it('rechaza ids de pregunta repetidos', () => {
      const form = aForm([aTextQuestion('q1'), aTextQuestion('q1')]);

      expect(validateFormDefinition(form)).toContainEqual(
        expect.objectContaining({ code: 'duplicateQuestionId', questionId: 'q1' }),
      );
    });

    it('rechaza dos preguntas con el mismo order', () => {
      const form: Form = {
        ...aForm([]),
        questions: [aTextQuestion('q1', { order: 1 }), aTextQuestion('q2', { order: 1 })],
      };

      expect(validateFormDefinition(form)).toContainEqual(
        expect.objectContaining({ code: 'duplicateQuestionOrder', questionId: 'q2' }),
      );
    });
  });

  describe('preguntas', () => {
    it('rechaza una pregunta sin texto', () => {
      const form = aForm([aTextQuestion('q1', { text: '  ' })]);

      expect(validateFormDefinition(form)).toEqual([
        expect.objectContaining({ code: 'emptyQuestionText', questionId: 'q1' }),
      ]);
    });

    it.each<[string, Question]>([
      ['selección única', aSingleChoiceQuestion('q1', [])],
      ['selección múltiple', aMultipleChoiceQuestion('q1', [])],
    ])('rechaza una pregunta de %s sin opciones', (_case, question) => {
      expect(validateFormDefinition(aForm([question]))).toEqual([
        expect.objectContaining({ code: 'missingOptions', questionId: 'q1' }),
      ]);
    });

    it('rechaza ids de opción repetidos dentro de una pregunta', () => {
      const form = aForm([aSingleChoiceQuestion('q1', ['a', 'b', 'a'])]);

      expect(validateFormDefinition(form)).toEqual([
        expect.objectContaining({ code: 'duplicateOptionId', questionId: 'q1', optionId: 'a' }),
      ]);
    });

    it.each<[string, Question]>([
      ['selección única', aSingleChoiceQuestion('q1')],
      ['selección múltiple', aMultipleChoiceQuestion('q1')],
    ])('rechaza cada opción sin texto en una pregunta de %s', (_case, question) => {
      const blank = {
        ...question,
        options: [
          { id: 'a', text: '', order: 1 },
          { id: 'b', text: 'Sí', order: 2 },
          { id: 'c', text: '  ', order: 3 },
        ],
      } as Question;

      expect(validateFormDefinition(aForm([blank]))).toEqual([
        { code: 'emptyOptionText', questionId: 'q1', optionId: 'a' },
        { code: 'emptyOptionText', questionId: 'q1', optionId: 'c' },
      ]);
    });

    it('permite repetir ids de opción en preguntas distintas', () => {
      const form = aForm([
        aSingleChoiceQuestion('q1', ['yes', 'no']),
        aSingleChoiceQuestion('q2', ['yes', 'no']),
      ]);

      expect(validateFormDefinition(form)).toEqual([]);
    });

    describe('texto', () => {
      it.each([
        ['minLength mayor que maxLength', { minLength: 10, maxLength: 5 }],
        ['minLength negativo', { minLength: -1 }],
        ['maxLength cero', { maxLength: 0 }],
      ])('rechaza %s', (_case, limits) => {
        expect(codes(validateFormDefinition(aForm([aTextQuestion('q1', limits)])))).toEqual([
          'invalidLengthRange',
        ]);
      });

      it('acepta minLength igual a maxLength', () => {
        const form = aForm([aTextQuestion('q1', { minLength: 5, maxLength: 5 })]);

        expect(validateFormDefinition(form)).toEqual([]);
      });
    });

    describe('selección múltiple', () => {
      it.each([
        ['minSelections mayor que maxSelections', { minSelections: 3, maxSelections: 2 }],
        ['minSelections mayor que la cantidad de opciones', { minSelections: 4 }],
        ['minSelections negativo', { minSelections: -1 }],
        ['maxSelections cero', { maxSelections: 0 }],
      ])('rechaza %s', (_case, limits) => {
        const form = aForm([aMultipleChoiceQuestion('q1', ['a', 'b', 'c'], limits)]);

        expect(codes(validateFormDefinition(form))).toEqual(['invalidSelectionRange']);
      });
    });

    describe('escala', () => {
      it.each([
        ['min igual a max', { min: 5, max: 5 }],
        ['min mayor que max', { min: 10, max: 1 }],
        ['límites no finitos', { min: 0, max: Number.POSITIVE_INFINITY }],
      ])('rechaza %s con invalidScaleRange', (_case, range) => {
        const form = aForm([aScaleQuestion('q1', range)]);

        expect(codes(validateFormDefinition(form))).toContain('invalidScaleRange');
      });

      it.each([
        ['step cero', { min: 1, max: 5, step: 0 }],
        ['step negativo', { min: 1, max: 5, step: -1 }],
        ['rango no divisible por step', { min: 1, max: 6, step: 2 }],
      ])('rechaza %s con invalidScaleStep', (_case, config) => {
        const form = aForm([aScaleQuestion('q1', config)]);

        expect(codes(validateFormDefinition(form))).toEqual(['invalidScaleStep']);
      });

      it('acepta pasos decimales que dividen el rango', () => {
        const form = aForm([aScaleQuestion('q1', { min: 0, max: 1, step: 0.1 })]);

        expect(validateFormDefinition(form)).toEqual([]);
      });
    });

    describe('fecha', () => {
      it.each([
        ['minDate posterior a maxDate', { minDate: '2026-12-31', maxDate: '2026-01-01' }],
        ['minDate mal formada', { minDate: '01/01/2026' }],
        ['maxDate inexistente', { maxDate: '2026-02-30' }],
      ])('rechaza %s', (_case, range) => {
        const form = aForm([aDateQuestion('q1', range)]);

        expect(codes(validateFormDefinition(form))).toEqual(['invalidDateRange']);
      });

      it('acepta minDate igual a maxDate', () => {
        const form = aForm([aDateQuestion('q1', { minDate: '2026-12-11', maxDate: '2026-12-11' })]);

        expect(validateFormDefinition(form)).toEqual([]);
      });
    });
  });

  describe('reglas de visibilidad', () => {
    it('rechaza una referencia a una pregunta inexistente', () => {
      const form = formWithRule(showIf(cmp('ghost', 'isAnswered')));

      expect(validateFormDefinition(form)).toEqual([
        { code: 'ruleUnknownQuestion', questionId: 'target', sourceQuestionId: 'ghost' },
      ]);
    });

    it('rechaza una regla que depende de la propia pregunta', () => {
      const form = formWithRule(showIf(cmp('target', 'isAnswered')));

      expect(validateFormDefinition(form)).toEqual([
        { code: 'ruleSelfReference', questionId: 'target', sourceQuestionId: 'target' },
      ]);
    });

    it('rechaza una regla que depende de una pregunta posterior', () => {
      const form = aForm([
        aTextQuestion('q1', { visibility: showIf(cmp('q2', 'isAnswered')) }),
        aTextQuestion('q2'),
      ]);

      expect(validateFormDefinition(form)).toEqual([
        { code: 'ruleForwardReference', questionId: 'q1', sourceQuestionId: 'q2' },
      ]);
    });

    it('decide qué es posterior según order y no según la posición en el arreglo', () => {
      const form: Form = {
        ...aForm([]),
        questions: [
          aTextQuestion('q2', { order: 2, visibility: showIf(cmp('q1', 'isAnswered')) }),
          aTextQuestion('q1', { order: 1 }),
        ],
      };

      expect(validateFormDefinition(form)).toEqual([]);
    });

    it('valida todas las comparaciones de grupos anidados', () => {
      const form = formWithRule(
        showIf(
          and(
            cmp('name', 'isAnswered'),
            or(cmp('ghost1', 'isAnswered'), cmp('ghost2', 'isAnswered')),
          ),
        ),
      );

      expect(validateFormDefinition(form)).toEqual([
        expect.objectContaining({ code: 'ruleUnknownQuestion', sourceQuestionId: 'ghost1' }),
        expect.objectContaining({ code: 'ruleUnknownQuestion', sourceQuestionId: 'ghost2' }),
      ]);
    });

    it('rechaza grupos vacíos, también anidados', () => {
      expect(codes(validateFormDefinition(formWithRule(showIf(and()))))).toEqual([
        'ruleEmptyGroup',
      ]);
      expect(
        codes(validateFormDefinition(formWithRule(showIf(or(cmp('name', 'isAnswered'), and()))))),
      ).toEqual(['ruleEmptyGroup']);
    });

    describe('compatibilidad del operador con el tipo de la pregunta de origen', () => {
      it.each<[string, Operator, ComparisonValue]>([
        ['name', 'greaterThan', 3],
        ['name', 'in', ['a']],
        ['country', 'includes', 'cl'],
        ['country', 'contains', 'c'],
        ['pets', 'equals', 'dog'],
        ['rating', 'contains', '3'],
        ['rating', 'before', '2026-01-01'],
        ['birthday', 'greaterThan', 3],
        ['birthday', 'notEquals', '2026-01-01'],
      ])('%s no admite %s', (sourceId, operator, value) => {
        const form = formWithRule(showIf(cmp(sourceId, operator, value)));

        expect(validateFormDefinition(form)).toEqual([
          { code: 'ruleIncompatibleOperator', questionId: 'target', sourceQuestionId: sourceId },
        ]);
      });
    });

    describe('valor de la comparación', () => {
      it.each<[string, Operator, ComparisonValue]>([
        ['name', 'equals', 'Ana'],
        ['name', 'contains', 'an'],
        ['country', 'equals', 'cl'],
        ['country', 'in', ['cl', 'ar']],
        ['pets', 'includes', 'dog'],
        ['pets', 'includesAll', ['dog', 'cat']],
        ['rating', 'greaterThanOrEqual', 3],
        ['birthday', 'before', '2000-01-01'],
      ])('acepta %s %s %j', (sourceId, operator, value) => {
        expect(
          validateFormDefinition(formWithRule(showIf(cmp(sourceId, operator, value)))),
        ).toEqual([]);
      });

      it.each<[string, Operator]>([
        ['name', 'equals'],
        ['country', 'notIn'],
        ['pets', 'includesAny'],
        ['rating', 'lessThan'],
        ['birthday', 'after'],
      ])('rechaza %s %s sin valor', (sourceId, operator) => {
        const form = formWithRule(showIf(cmp(sourceId, operator)));

        expect(validateFormDefinition(form)).toEqual([
          { code: 'ruleMissingValue', questionId: 'target', sourceQuestionId: sourceId },
        ]);
      });

      it('isAnswered e isNotAnswered no necesitan valor', () => {
        const form = formWithRule(
          showIf(and(cmp('name', 'isAnswered'), cmp('pets', 'isNotAnswered'))),
        );

        expect(validateFormDefinition(form)).toEqual([]);
      });

      it.each<[string, string, Operator, ComparisonValue]>([
        ['texto comparado con un número', 'name', 'equals', 3],
        ['opción inexistente en selección única', 'country', 'equals', 'br'],
        ['lista con opción inexistente en selección única', 'country', 'in', ['cl', 'br']],
        ['lista vacía en selección única', 'country', 'in', []],
        ['una lista donde se espera un id', 'country', 'equals', ['cl']],
        ['opción inexistente en selección múltiple', 'pets', 'includes', 'lizard'],
        ['lista vacía en selección múltiple', 'pets', 'includesAny', []],
        ['un id donde se espera una lista', 'pets', 'includesAll', 'dog'],
        ['escala comparada con un texto', 'rating', 'equals', '3'],
        ['escala comparada con NaN', 'rating', 'equals', Number.NaN],
        ['fecha mal formada', 'birthday', 'before', '01/01/2000'],
        ['fecha inexistente', 'birthday', 'after', '2026-02-30'],
      ])('rechaza %s', (_case, sourceId, operator, value) => {
        const form = formWithRule(showIf(cmp(sourceId, operator, value)));

        expect(validateFormDefinition(form)).toEqual([
          { code: 'ruleInvalidValue', questionId: 'target', sourceQuestionId: sourceId },
        ]);
      });
    });
  });

  it('reporta todos los errores del formulario a la vez', () => {
    const form = aForm(
      [
        aSingleChoiceQuestion('q1', []),
        aScaleQuestion('q2', { min: 5, max: 1 }),
        aTextQuestion('q3', { visibility: showIf(cmp('ghost', 'isAnswered')) }),
      ],
      { title: '' },
    );

    expect(codes(validateFormDefinition(form))).toEqual(
      expect.arrayContaining([
        'emptyTitle',
        'missingOptions',
        'invalidScaleRange',
        'ruleUnknownQuestion',
      ]),
    );
  });

  it('no modifica el formulario', () => {
    const form = deepFreeze(
      aForm([
        { ...aSingleChoiceQuestion('q1'), options: options('b', 'a') },
        aTextQuestion('q2', { visibility: showIf(cmp('q1', 'equals', 'a')) }),
      ]),
    );

    expect(() => validateFormDefinition(form)).not.toThrow();
  });
});
