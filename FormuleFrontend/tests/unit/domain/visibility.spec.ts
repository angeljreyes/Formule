import { describe, expect, it } from 'vitest';

import { evaluateVisibility, type Form, type Question } from '@/domain';
import {
  aForm,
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

describe('evaluateVisibility', () => {
  it('sin reglas, todas las preguntas son visibles', () => {
    const form = aForm([aTextQuestion('q1'), aTextQuestion('q2'), aTextQuestion('q3')]);

    expect(evaluateVisibility(form, {})).toEqual({ q1: true, q2: true, q3: true });
  });

  it('devuelve una entrada por cada pregunta del formulario', () => {
    const form = aForm([
      aTextQuestion('q1'),
      aTextQuestion('q2', { visibility: showIf(cmp('q1', 'isAnswered')) }),
    ]);

    expect(Object.keys(evaluateVisibility(form, {})).sort()).toEqual(['q1', 'q2']);
  });

  it('un formulario sin preguntas produce un mapa vacío', () => {
    expect(evaluateVisibility(aForm([]), {})).toEqual({});
  });

  describe('acción show', () => {
    const form = aForm([
      aSingleChoiceQuestion('hasPets', ['yes', 'no']),
      aTextQuestion('petName', { visibility: showIf(cmp('hasPets', 'equals', 'yes')) }),
    ]);

    it('la pregunta parte oculta mientras no haya respuesta', () => {
      expect(evaluateVisibility(form, {}).petName).toBe(false);
    });

    it('se muestra cuando la condición se cumple', () => {
      expect(evaluateVisibility(form, { hasPets: 'yes' }).petName).toBe(true);
    });

    it('permanece oculta cuando la condición no se cumple', () => {
      expect(evaluateVisibility(form, { hasPets: 'no' }).petName).toBe(false);
    });
  });

  describe('acción hide', () => {
    const form = aForm([
      aSingleChoiceQuestion('employed', ['yes', 'no']),
      aTextQuestion('jobSearch', { visibility: hideIf(cmp('employed', 'equals', 'yes')) }),
    ]);

    it('la pregunta parte visible mientras no haya respuesta', () => {
      expect(evaluateVisibility(form, {}).jobSearch).toBe(true);
    });

    it('se oculta cuando la condición se cumple', () => {
      expect(evaluateVisibility(form, { employed: 'yes' }).jobSearch).toBe(false);
    });

    it('permanece visible cuando la condición no se cumple', () => {
      expect(evaluateVisibility(form, { employed: 'no' }).jobSearch).toBe(true);
    });
  });

  it('evalúa condiciones compuestas con AND / OR', () => {
    const form = aForm([
      aScaleQuestion('age', { min: 0, max: 120 }),
      aSingleChoiceQuestion('country', ['cl', 'ar']),
      aTextQuestion('rut', {
        visibility: showIf(
          and(cmp('country', 'equals', 'cl'), cmp('age', 'greaterThanOrEqual', 18)),
        ),
      }),
      aTextQuestion('contact', {
        visibility: showIf(or(cmp('country', 'equals', 'ar'), cmp('age', 'lessThan', 18))),
      }),
    ]);

    expect(evaluateVisibility(form, { age: 30, country: 'cl' })).toMatchObject({
      rut: true,
      contact: false,
    });
    expect(evaluateVisibility(form, { age: 15, country: 'cl' })).toMatchObject({
      rut: false,
      contact: true,
    });
  });

  describe('cascada', () => {
    // q1 → q2 (show si q1 = yes) → q3 (show si q2 = yes) → q4 (sin regla)
    const form = aForm([
      aSingleChoiceQuestion('q1', ['yes', 'no']),
      aSingleChoiceQuestion('q2', ['yes', 'no'], {
        visibility: showIf(cmp('q1', 'equals', 'yes')),
      }),
      aTextQuestion('q3', { visibility: showIf(cmp('q2', 'equals', 'yes')) }),
      aTextQuestion('q4'),
    ]);

    it('muestra la cadena completa cuando todas las condiciones se cumplen', () => {
      expect(evaluateVisibility(form, { q1: 'yes', q2: 'yes' })).toEqual({
        q1: true,
        q2: true,
        q3: true,
        q4: true,
      });
    });

    it('al ocultarse una pregunta se ocultan las que dependen de ella aunque conserve su respuesta', () => {
      // q2 conserva 'yes', pero al estar oculta se trata como sin respuesta → q3 también se oculta.
      expect(evaluateVisibility(form, { q1: 'no', q2: 'yes', q3: 'texto' })).toEqual({
        q1: true,
        q2: false,
        q3: false,
        q4: true,
      });
    });

    it('al volver a cumplirse la condición, las respuestas conservadas vuelven a tener efecto', () => {
      const answers = { q1: 'no', q2: 'yes' };
      expect(evaluateVisibility(form, answers).q3).toBe(false);

      expect(evaluateVisibility(form, { ...answers, q1: 'yes' }).q3).toBe(true);
    });

    it('una regla hide que depende de una pregunta oculta ve esa pregunta como sin respuesta', () => {
      const withHide = aForm([
        aSingleChoiceQuestion('q1', ['yes', 'no']),
        aSingleChoiceQuestion('q2', ['yes', 'no'], {
          visibility: showIf(cmp('q1', 'equals', 'yes')),
        }),
        aTextQuestion('q3', { visibility: hideIf(cmp('q2', 'equals', 'yes')) }),
      ]);

      // q2 = yes ocultaría q3, pero q2 está oculta → su respuesta no cuenta → q3 visible.
      expect(evaluateVisibility(withHide, { q1: 'no', q2: 'yes' }).q3).toBe(true);
      expect(evaluateVisibility(withHide, { q1: 'yes', q2: 'yes' }).q3).toBe(false);
    });

    it('isNotAnswered se cumple cuando la pregunta de origen está oculta', () => {
      const withNotAnswered = aForm([
        aSingleChoiceQuestion('q1', ['yes', 'no']),
        aTextQuestion('q2', { visibility: showIf(cmp('q1', 'equals', 'yes')) }),
        aTextQuestion('q3', { visibility: showIf(cmp('q2', 'isNotAnswered')) }),
      ]);

      expect(evaluateVisibility(withNotAnswered, { q1: 'no', q2: 'respuesta' }).q3).toBe(true);
      expect(evaluateVisibility(withNotAnswered, { q1: 'yes', q2: 'respuesta' }).q3).toBe(false);
    });
  });

  describe('orden de evaluación', () => {
    it('usa la propiedad order y no la posición en el arreglo', () => {
      const q1 = aSingleChoiceQuestion('q1', ['yes', 'no'], { order: 1 });
      const q2 = aSingleChoiceQuestion('q2', ['yes', 'no'], {
        order: 2,
        visibility: showIf(cmp('q1', 'equals', 'yes')),
      });
      const q3 = aTextQuestion('q3', { order: 3, visibility: showIf(cmp('q2', 'equals', 'yes')) });
      const unordered: Form = { ...aForm([]), questions: [q3, q1, q2] };

      expect(evaluateVisibility(unordered, { q1: 'no', q2: 'yes' })).toEqual({
        q1: true,
        q2: false,
        q3: false,
      });
      expect(evaluateVisibility(unordered, { q1: 'yes', q2: 'yes' })).toEqual({
        q1: true,
        q2: true,
        q3: true,
      });
    });

    it('una referencia a una pregunta posterior se trata como sin respuesta', () => {
      const form = aForm([
        aTextQuestion('q1', { visibility: showIf(cmp('q2', 'isAnswered')) }),
        aTextQuestion('q2'),
      ]);

      expect(evaluateVisibility(form, { q2: 'respuesta' }).q1).toBe(false);
    });

    it('una referencia a sí misma se trata como sin respuesta', () => {
      const form = aForm([aTextQuestion('q1', { visibility: hideIf(cmp('q1', 'isAnswered')) })]);

      expect(evaluateVisibility(form, { q1: 'respuesta' }).q1).toBe(true);
    });

    it('una referencia a una pregunta inexistente se trata como sin respuesta', () => {
      const form = aForm([
        aTextQuestion('q1', { visibility: showIf(cmp('ghost', 'isNotAnswered')) }),
      ]);

      expect(evaluateVisibility(form, {}).q1).toBe(true);
    });
  });

  it('ignora respuestas de preguntas que no pertenecen al formulario', () => {
    const form = aForm([aTextQuestion('q1')]);

    expect(evaluateVisibility(form, { other: 'x' })).toEqual({ q1: true });
  });

  it('no modifica el formulario ni las respuestas', () => {
    const form = deepFreeze(
      aForm([
        aSingleChoiceQuestion('q1', ['yes', 'no']),
        aTextQuestion('q2', { visibility: showIf(cmp('q1', 'equals', 'yes')) }),
      ]),
    );
    const answers = deepFreeze({ q1: 'yes', q2: 'texto' });

    expect(() => evaluateVisibility(form, answers)).not.toThrow();
  });

  it('evalúa un formulario de 1000 preguntas encadenadas en menos de 100 ms', () => {
    const questions: Question[] = Array.from({ length: 1000 }, (_, index) =>
      index === 0
        ? aTextQuestion('q0')
        : aTextQuestion(`q${index}`, {
            visibility: showIf(
              and(cmp(`q${index - 1}`, 'isAnswered'), cmp(`q${index - 1}`, 'notContains', 'stop')),
            ),
          }),
    );
    const form = aForm(questions);
    const answers = Object.fromEntries(questions.map((question) => [question.id, 'ok']));

    const start = performance.now();
    const visibility = evaluateVisibility(form, answers);
    const elapsed = performance.now() - start;

    expect(visibility.q999).toBe(true);
    expect(elapsed).toBeLessThan(100);

    // Cortar la cadena en el medio oculta todo lo que sigue.
    const cut = evaluateVisibility(form, { ...answers, q500: 'stop' });
    expect(cut.q500).toBe(true);
    expect(cut.q501).toBe(false);
    expect(cut.q999).toBe(false);
  });
});
