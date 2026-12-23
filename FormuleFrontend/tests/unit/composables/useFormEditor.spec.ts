import { describe, expect, it } from 'vitest';

import { useFormEditor } from '@/composables/useFormEditor';
import type { DefinitionError, Form, Question } from '@/domain';
import {
  aForm,
  aMultipleChoiceQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
  cmp,
  deepFreeze,
  sequentialIds,
  showIf,
} from '../helpers/builders';

function editorOf(questions: Question[] = [], overrides: Partial<Omit<Form, 'questions'>> = {}) {
  const form = deepFreeze(aForm(questions, { status: 'draft', ...overrides }));
  return useFormEditor(form, sequentialIds());
}

const codes = (errors: DefinitionError[]) => errors.map((error) => error.code);

describe('useFormEditor', () => {
  describe('edición', () => {
    it('empieza con el formulario recibido', () => {
      const editor = editorOf([aTextQuestion('q')], { title: 'Encuesta' });

      expect(editor.form.value).toMatchObject({ title: 'Encuesta', questions: [{ id: 'q' }] });
      expect(editor.locked.value).toBe(false);
    });

    it('cambia el título y la descripción', () => {
      const editor = editorOf();

      editor.setTitle('Nuevo');
      editor.setDescription('Detalle');

      expect(editor.form.value).toMatchObject({ title: 'Nuevo', description: 'Detalle' });
    });

    it('una descripción en blanco se elimina', () => {
      const editor = editorOf([], { description: 'Detalle' });

      editor.setDescription('  ');

      expect(editor.form.value).not.toHaveProperty('description');
    });

    it('agrega preguntas al final y devuelve su id', () => {
      const editor = editorOf([aTextQuestion('q')]);

      const id = editor.addQuestion('date');

      expect(id).toBe('id-1');
      expect(editor.form.value.questions.map((q) => q.id)).toEqual(['q', 'id-1']);
    });

    it('inserta una pregunta entre otras dos', () => {
      const editor = editorOf([aTextQuestion('a'), aTextQuestion('b')]);

      const id = editor.addQuestion('scale', 1);

      expect(editor.form.value.questions.map((q) => [q.id, q.order])).toEqual([
        ['a', 1],
        [id, 2],
        ['b', 3],
      ]);
    });

    it('agrega y elimina opciones', () => {
      const editor = editorOf([aSingleChoiceQuestion('q', ['a', 'b'])]);

      const optionId = editor.addOption('q', 1);
      editor.removeOption('q', 'b');

      expect(editor.form.value.questions[0]).toMatchObject({
        options: [{ id: 'a' }, { id: optionId, text: '' }],
      });
    });

    it('actualiza, mueve, convierte y elimina preguntas', () => {
      const editor = editorOf([aSingleChoiceQuestion('a'), aTextQuestion('b'), aTextQuestion('c')]);

      editor.updateQuestion(aTextQuestion('b', { text: 'Cambiada' }));
      editor.convertChoiceQuestion('a', 'multipleChoice');
      editor.moveQuestion('a', 1);
      editor.removeQuestion('c');

      expect(editor.form.value.questions).toEqual([
        aTextQuestion('b', { text: 'Cambiada', order: 1 }),
        aMultipleChoiceQuestion('a', ['a', 'b', 'c'], { order: 2 }),
      ]);
    });
  });

  describe('errores', () => {
    it('no muestra lo que falta por completar antes de intentar publicar', () => {
      const editor = editorOf([], { title: '' });
      editor.addQuestion('singleChoice');

      expect(editor.shownErrors.value).toEqual([]);
    });

    it('muestra al instante una regla rota al reordenar', () => {
      const editor = editorOf([
        aTextQuestion('a'),
        aTextQuestion('b', { visibility: showIf(cmp('a', 'isAnswered')) }),
      ]);

      editor.moveQuestion('b', 0);

      expect(codes(editor.shownErrors.value)).toEqual(['ruleForwardReference']);
    });

    it('muestra al instante un límite inválido', () => {
      const editor = editorOf([aTextQuestion('a')]);

      editor.updateQuestion(aTextQuestion('a', { minLength: 5, maxLength: 2 }));

      expect(codes(editor.shownErrors.value)).toEqual(['invalidLengthRange']);
    });
  });

  describe('publicación', () => {
    it('publica un formulario válido y lo bloquea', () => {
      const editor = editorOf([aTextQuestion('q')]);

      expect(editor.publish()).toEqual({ ok: true });
      expect(editor.form.value.status).toBe('published');
      expect(editor.locked.value).toBe(true);
    });

    it('rechaza un formulario con errores, los devuelve y los muestra en vivo', () => {
      const editor = editorOf([aTextQuestion('q', { text: '' })], { title: '' });

      const result = editor.publish();

      expect(result).toEqual({
        ok: false,
        errors: [{ code: 'emptyTitle' }, { code: 'emptyQuestionText', questionId: 'q' }],
      });
      expect(editor.form.value.status).toBe('draft');
      expect(codes(editor.shownErrors.value)).toEqual(['emptyTitle', 'emptyQuestionText']);

      editor.setTitle('Listo');

      expect(codes(editor.shownErrors.value)).toEqual(['emptyQuestionText']);
    });

    it('no se puede editar mientras está publicado', () => {
      const editor = editorOf([aSingleChoiceQuestion('q')], { status: 'published' });
      const before = editor.form.value;

      editor.setTitle('Otro');
      editor.setDescription('Otra');
      editor.removeQuestion('q');
      editor.updateQuestion(aSingleChoiceQuestion('q', ['z']));

      expect(editor.addQuestion('text')).toBeUndefined();
      expect(editor.addOption('q')).toBeUndefined();
      expect(editor.form.value).toBe(before);
    });

    it('al volver a borrador se puede editar otra vez', () => {
      const editor = editorOf([aTextQuestion('q')], { status: 'published' });

      editor.unpublish();
      editor.setTitle('Otro');

      expect(editor.form.value).toMatchObject({ status: 'draft', title: 'Otro' });
    });

    it('tras publicar y volver a borrador no arrastra los avisos del intento anterior', () => {
      const editor = editorOf([aTextQuestion('q')], { title: '' });
      editor.publish();
      editor.setTitle('Listo');
      editor.publish();
      editor.unpublish();

      editor.addQuestion('text');

      expect(editor.shownErrors.value).toEqual([]);
    });
  });
});
