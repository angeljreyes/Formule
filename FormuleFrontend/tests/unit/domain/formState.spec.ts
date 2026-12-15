import { describe, expect, it } from 'vitest';

import { buildSubmission, computeFormState, type Form } from '@/domain';
import {
  aForm,
  aMultipleChoiceQuestion,
  aScaleQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
  cmp,
  deepFreeze,
  showIf,
} from '../helpers/builders';

/**
 * Encuesta de ejemplo:
 * 1. hasPets (requerida): ¿Tienes mascotas? yes / no
 * 2. petNames (requerida, show si hasPets = yes): nombres de las mascotas
 * 3. petTypes (opcional, show si hasPets = yes): tipos de mascota
 * 4. rating (requerida): satisfacción 1–5
 * 5. comment (opcional, mínimo 10 caracteres)
 */
function survey(overrides: Partial<Omit<Form, 'questions'>> = {}): Form {
  return aForm(
    [
      aSingleChoiceQuestion('hasPets', ['yes', 'no'], { required: true }),
      aTextQuestion('petNames', {
        required: true,
        visibility: showIf(cmp('hasPets', 'equals', 'yes')),
      }),
      aMultipleChoiceQuestion('petTypes', ['dog', 'cat'], {
        visibility: showIf(cmp('hasPets', 'equals', 'yes')),
      }),
      aScaleQuestion('rating', { required: true }),
      aTextQuestion('comment', { minLength: 10 }),
    ],
    overrides,
  );
}

describe('computeFormState', () => {
  it('expone la visibilidad calculada de cada pregunta', () => {
    const state = computeFormState(survey(), { hasPets: 'no' });

    expect(state.visibility).toEqual({
      hasPets: true,
      petNames: false,
      petTypes: false,
      rating: true,
      comment: true,
    });
  });

  it('lista solo las preguntas visibles, ordenadas por order', () => {
    const form = survey();
    const reversed: Form = { ...form, questions: [...form.questions].reverse() };

    const state = computeFormState(reversed, { hasPets: 'no' });

    expect(state.visibleQuestions.map((question) => question.id)).toEqual([
      'hasPets',
      'rating',
      'comment',
    ]);
  });

  describe('errores', () => {
    it('reporta los errores de las preguntas visibles, indexados por id', () => {
      const state = computeFormState(survey(), { hasPets: 'yes', comment: 'corto' });

      expect(state.errors).toEqual({
        petNames: [{ questionId: 'petNames', code: 'required' }],
        rating: [{ questionId: 'rating', code: 'required' }],
        comment: [{ questionId: 'comment', code: 'tooShort', params: { minLength: 10 } }],
      });
    });

    it('una pregunta requerida oculta no genera errores', () => {
      const state = computeFormState(survey(), { hasPets: 'no', rating: 4 });

      expect(state.errors).toEqual({});
    });

    it('la respuesta inválida de una pregunta oculta no genera errores', () => {
      const state = computeFormState(survey(), {
        hasPets: 'no',
        petTypes: ['lizard'],
        rating: 4,
      });

      expect(state.errors).toEqual({});
    });

    it('no incluye entradas para preguntas sin errores', () => {
      const state = computeFormState(survey(), { hasPets: 'no' });

      expect(Object.keys(state.errors)).toEqual(['rating']);
    });
  });

  describe('progreso', () => {
    it('cuenta solo las preguntas visibles', () => {
      expect(computeFormState(survey(), {}).progress).toEqual({ answered: 0, total: 3 });
      expect(computeFormState(survey(), { hasPets: 'yes' }).progress).toEqual({
        answered: 1,
        total: 5,
      });
    });

    it('no cuenta respuestas de preguntas ocultas', () => {
      const state = computeFormState(survey(), {
        hasPets: 'no',
        petNames: 'Firulais',
        rating: 3,
      });

      expect(state.progress).toEqual({ answered: 2, total: 3 });
    });

    it('no cuenta respuestas vacías', () => {
      const state = computeFormState(survey(), { hasPets: 'yes', petNames: '  ', petTypes: [] });

      expect(state.progress).toEqual({ answered: 1, total: 5 });
    });
  });

  describe('canSubmit', () => {
    it('es verdadero cuando no hay errores en preguntas visibles', () => {
      expect(computeFormState(survey(), { hasPets: 'no', rating: 5 }).canSubmit).toBe(true);
    });

    it('es verdadero aunque una pregunta requerida oculta no tenga respuesta', () => {
      const state = computeFormState(survey(), { hasPets: 'no', rating: 5 });

      expect(state.visibility.petNames).toBe(false);
      expect(state.canSubmit).toBe(true);
    });

    it('es falso si hay algún error en una pregunta visible', () => {
      expect(computeFormState(survey(), { hasPets: 'yes', rating: 5 }).canSubmit).toBe(false);
      expect(
        computeFormState(survey(), { hasPets: 'no', rating: 5, comment: 'corto' }).canSubmit,
      ).toBe(false);
    });

    it.each(['draft', 'closed'] as const)(
      'es falso si el formulario está en estado %s',
      (status) => {
        expect(computeFormState(survey({ status }), { hasPets: 'no', rating: 5 }).canSubmit).toBe(
          false,
        );
      },
    );
  });

  it('no modifica el formulario ni las respuestas', () => {
    const form = deepFreeze(survey());
    const answers = deepFreeze({ hasPets: 'yes', petTypes: ['cat'], rating: 2 });

    expect(() => computeFormState(form, answers)).not.toThrow();
  });
});

describe('buildSubmission', () => {
  it('incluye las respuestas de preguntas visibles y contestadas, en orden de las preguntas', () => {
    const submission = buildSubmission(survey(), {
      rating: 4,
      petTypes: ['dog', 'cat'],
      hasPets: 'yes',
      petNames: 'Firulais y Michi',
    });

    expect(submission).toEqual({
      formId: 'form-1',
      answers: [
        { questionId: 'hasPets', value: 'yes' },
        { questionId: 'petNames', value: 'Firulais y Michi' },
        { questionId: 'petTypes', value: ['dog', 'cat'] },
        { questionId: 'rating', value: 4 },
      ],
    });
  });

  it('excluye las preguntas ocultas aunque conserven respuesta', () => {
    const submission = buildSubmission(survey(), {
      hasPets: 'no',
      petNames: 'Firulais',
      petTypes: ['dog'],
      rating: 4,
    });

    expect(submission.answers).toEqual([
      { questionId: 'hasPets', value: 'no' },
      { questionId: 'rating', value: 4 },
    ]);
  });

  it('excluye las preguntas sin respuesta o con respuesta vacía', () => {
    const submission = buildSubmission(survey(), { hasPets: 'yes', petNames: '   ', petTypes: [] });

    expect(submission.answers).toEqual([{ questionId: 'hasPets', value: 'yes' }]);
  });

  it('ignora respuestas de preguntas que no pertenecen al formulario', () => {
    const submission = buildSubmission(survey(), { hasPets: 'no', intruder: 'x' });

    expect(submission.answers).toEqual([{ questionId: 'hasPets', value: 'no' }]);
  });

  it('incluye el cero como respuesta de una escala', () => {
    const form = aForm([aScaleQuestion('nps', { min: 0, max: 10 })]);

    expect(buildSubmission(form, { nps: 0 }).answers).toEqual([{ questionId: 'nps', value: 0 }]);
  });

  it('no modifica el formulario ni las respuestas', () => {
    const form = deepFreeze(survey());
    const answers = deepFreeze({ hasPets: 'yes', petTypes: ['cat'], rating: 2 });

    expect(() => buildSubmission(form, answers)).not.toThrow();
  });
});
