import { describe, expect, it } from 'vitest';
import { ref, shallowRef } from 'vue';

import { useFormFill } from '@/composables/useFormFill';
import type { Form } from '@/domain';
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

/** q1 (sí/no, requerida) → q2 (texto requerido, visible si q1 = 'yes') → q3 (escala, visible si q2 está respondida). */
function chainedForm(): Form {
  return aForm([
    aSingleChoiceQuestion('q1', ['yes', 'no'], { required: true }),
    aTextQuestion('q2', { required: true, visibility: showIf(cmp('q1', 'equals', 'yes')) }),
    aScaleQuestion('q3', { required: true, visibility: showIf(cmp('q2', 'isAnswered')) }),
  ]);
}

describe('useFormFill', () => {
  describe('estado inicial', () => {
    it('empieza sin respuestas', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1')]));

      expect(fill.answers.value).toEqual({});
    });

    it('calcula el estado del formulario con el dominio', () => {
      const fill = useFormFill(chainedForm());

      expect(fill.state.value.visibleQuestions.map((q) => q.id)).toEqual(['q1']);
      expect(fill.state.value.progress).toEqual({ answered: 0, total: 1 });
      expect(fill.state.value.canSubmit).toBe(false);
    });

    it('no muestra errores aunque haya preguntas requeridas vacías', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1', { required: true })]));

      expect(fill.state.value.errors).toHaveProperty('q1');
      expect(fill.shownErrors.value).toEqual({});
    });
  });

  describe('setAnswer', () => {
    it('guarda la respuesta', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1')]));

      fill.setAnswer('q1', 'Hola');

      expect(fill.answers.value).toEqual({ q1: 'Hola' });
    });

    it('borra la respuesta con undefined', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1'), aTextQuestion('q2')]));
      fill.setAnswer('q1', 'Hola');
      fill.setAnswer('q2', 'Chao');

      fill.setAnswer('q1', undefined);

      expect(fill.answers.value).toEqual({ q2: 'Chao' });
    });

    it('reemplaza el objeto de respuestas en vez de mutarlo', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1')]));
      const before = fill.answers.value;

      fill.setAnswer('q1', 'Hola');

      expect(fill.answers.value).not.toBe(before);
      expect(before).toEqual({});
    });

    it('actualiza la visibilidad y el progreso', () => {
      const fill = useFormFill(chainedForm());

      fill.setAnswer('q1', 'yes');

      expect(fill.state.value.visibleQuestions.map((q) => q.id)).toEqual(['q1', 'q2']);
      expect(fill.state.value.progress).toEqual({ answered: 1, total: 2 });
    });

    it('no muestra errores mientras el usuario no abandona la pregunta', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1', { minLength: 10 })]));

      fill.setAnswer('q1', 'Hola');

      expect(fill.shownErrors.value).toEqual({});
    });
  });

  describe('leave', () => {
    it('muestra los errores de una pregunta modificada al abandonarla', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1', { minLength: 10 })]));

      fill.setAnswer('q1', 'Hola');
      fill.leave('q1');

      expect(fill.shownErrors.value).toEqual({
        q1: [{ questionId: 'q1', code: 'tooShort', params: { minLength: 10 } }],
      });
    });

    it('muestra required si el usuario escribió, vació la pregunta y la abandonó', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1', { required: true })]));

      fill.setAnswer('q1', 'Hola');
      fill.setAnswer('q1', '');
      fill.leave('q1');

      expect(fill.shownErrors.value).toEqual({ q1: [{ questionId: 'q1', code: 'required' }] });
    });

    it('no muestra errores si el usuario abandona una pregunta que no modificó', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1', { required: true })]));

      fill.leave('q1');

      expect(fill.shownErrors.value).toEqual({});
    });

    it('solo afecta a la pregunta abandonada', () => {
      const fill = useFormFill(
        aForm([aTextQuestion('q1', { minLength: 10 }), aTextQuestion('q2', { minLength: 10 })]),
      );

      fill.setAnswer('q1', 'Hola');
      fill.setAnswer('q2', 'Hola');
      fill.leave('q1');

      expect(Object.keys(fill.shownErrors.value)).toEqual(['q1']);
    });

    it('una vez visible, el error se actualiza en vivo y desaparece al corregirlo', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1', { minLength: 10 })]));
      fill.setAnswer('q1', 'Hola');
      fill.leave('q1');

      fill.setAnswer('q1', 'Hola, ¿cómo estás?');

      expect(fill.shownErrors.value).toEqual({});
    });

    it('una vez visible, un error nuevo de la misma pregunta se muestra sin volver a abandonarla', () => {
      const fill = useFormFill(
        aForm([aMultipleChoiceQuestion('q1', ['a', 'b', 'c'], { minSelections: 2 })]),
      );
      fill.setAnswer('q1', ['a', 'b']);
      fill.leave('q1');
      expect(fill.shownErrors.value).toEqual({});

      fill.setAnswer('q1', ['a']);

      expect(fill.shownErrors.value).toEqual({
        q1: [{ questionId: 'q1', code: 'tooFewSelections', params: { minSelections: 2 } }],
      });
    });
  });

  describe('visibilidad', () => {
    it('nunca muestra errores de preguntas ocultas, aunque se hayan manipulado', () => {
      const fill = useFormFill(chainedForm());
      fill.setAnswer('q1', 'yes');
      fill.setAnswer('q2', 'Hola');
      fill.setAnswer('q2', '');
      fill.leave('q2');
      expect(fill.shownErrors.value).toHaveProperty('q2');

      fill.setAnswer('q1', 'no');

      expect(fill.shownErrors.value).not.toHaveProperty('q2');
    });

    it('conserva la respuesta de una pregunta oculta y la recupera al volver a mostrarla', () => {
      const fill = useFormFill(chainedForm());
      fill.setAnswer('q1', 'yes');
      fill.setAnswer('q2', 'Hola');

      fill.setAnswer('q1', 'no');
      expect(fill.state.value.visibleQuestions.map((q) => q.id)).toEqual(['q1']);
      expect(fill.answers.value.q2).toBe('Hola');

      fill.setAnswer('q1', 'yes');
      expect(fill.state.value.visibleQuestions.map((q) => q.id)).toEqual(['q1', 'q2', 'q3']);
    });

    it('refleja la cascada: ocultar una pregunta oculta las que dependen de ella', () => {
      const fill = useFormFill(chainedForm());
      fill.setAnswer('q1', 'yes');
      fill.setAnswer('q2', 'Hola');
      expect(fill.state.value.visibility.q3).toBe(true);

      fill.setAnswer('q1', 'no');

      expect(fill.state.value.visibility).toEqual({ q1: true, q2: false, q3: false });
    });

    it('al volver a mostrarse, una pregunta manipulada vuelve a mostrar sus errores', () => {
      const fill = useFormFill(chainedForm());
      fill.setAnswer('q1', 'yes');
      fill.setAnswer('q2', '');
      fill.leave('q2');
      fill.setAnswer('q1', 'no');

      fill.setAnswer('q1', 'yes');

      expect(fill.shownErrors.value).toEqual({ q2: [{ questionId: 'q2', code: 'required' }] });
    });
  });

  describe('submit', () => {
    it('devuelve el envío con las respuestas visibles cuando el formulario es válido', () => {
      const fill = useFormFill(chainedForm());
      fill.setAnswer('q1', 'yes');
      fill.setAnswer('q2', 'Hola');
      fill.setAnswer('q3', 4);

      expect(fill.submit()).toEqual({
        ok: true,
        submission: {
          formId: 'form-1',
          answers: [
            { questionId: 'q1', value: 'yes' },
            { questionId: 'q2', value: 'Hola' },
            { questionId: 'q3', value: 4 },
          ],
        },
      });
    });

    it('no incluye en el envío las respuestas de preguntas ocultas', () => {
      const fill = useFormFill(chainedForm());
      fill.setAnswer('q1', 'yes');
      fill.setAnswer('q2', 'Hola');
      fill.setAnswer('q1', 'no');

      expect(fill.submit()).toEqual({
        ok: true,
        submission: { formId: 'form-1', answers: [{ questionId: 'q1', value: 'no' }] },
      });
    });

    it('falla e informa las preguntas visibles inválidas en orden', () => {
      const fill = useFormFill(
        aForm([
          aTextQuestion('q1'),
          aTextQuestion('q2', { required: true }),
          aTextQuestion('q3', { minLength: 10 }),
          aTextQuestion('q4', { required: true }),
        ]),
      );
      fill.setAnswer('q3', 'Hola');

      expect(fill.submit()).toEqual({ ok: false, invalidQuestionIds: ['q2', 'q3', 'q4'] });
    });

    it('tras un intento fallido muestra todos los errores visibles, aunque no se hayan tocado', () => {
      const fill = useFormFill(chainedForm());
      fill.setAnswer('q1', 'yes');

      fill.submit();

      expect(fill.shownErrors.value).toEqual({ q2: [{ questionId: 'q2', code: 'required' }] });
    });

    it('tras un intento fallido muestra los errores de preguntas que aparecen después', () => {
      const fill = useFormFill(chainedForm());
      fill.setAnswer('q1', 'yes');
      fill.submit();

      fill.setAnswer('q2', 'Hola');

      expect(fill.shownErrors.value).toEqual({ q3: [{ questionId: 'q3', code: 'required' }] });
    });

    it('falla sin preguntas inválidas si el formulario no acepta respuestas', () => {
      const fill = useFormFill(aForm([aTextQuestion('q1')], { status: 'closed' }));
      fill.setAnswer('q1', 'Hola');

      expect(fill.submit()).toEqual({ ok: false, invalidQuestionIds: [] });
    });
  });

  describe('formulario reactivo', () => {
    it('acepta un getter', () => {
      const form = chainedForm();
      const fill = useFormFill(() => form);

      expect(fill.state.value.visibleQuestions.map((q) => q.id)).toEqual(['q1']);
    });

    it('recalcula el estado cuando cambia el formulario', () => {
      const form = shallowRef(aForm([aTextQuestion('q1')], { status: 'draft' }));
      const fill = useFormFill(form);
      expect(fill.state.value.canSubmit).toBe(false);

      form.value = { ...form.value, status: 'published' };

      expect(fill.state.value.canSubmit).toBe(true);
    });

    it('funciona con un ref profundo', () => {
      const form = ref(chainedForm());
      const fill = useFormFill(form);

      fill.setAnswer('q1', 'yes');

      expect(fill.state.value.visibleQuestions.map((q) => q.id)).toEqual(['q1', 'q2']);
    });
  });

  it('no muta el formulario', () => {
    const form = deepFreeze(chainedForm());
    const fill = useFormFill(form);

    fill.setAnswer('q1', 'yes');
    fill.setAnswer('q2', 'Hola');
    fill.leave('q2');
    fill.submit();

    expect(fill.state.value.visibleQuestions).toHaveLength(3);
  });
});
