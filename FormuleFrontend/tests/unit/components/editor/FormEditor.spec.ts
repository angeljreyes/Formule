import { RouterLinkStub, enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import FormEditor from '@/components/editor/FormEditor.vue';
import type { Form, Question } from '@/domain';
import {
  aDateQuestion,
  aForm,
  aMultipleChoiceQuestion,
  aScaleQuestion,
  aSingleChoiceQuestion,
  aTextQuestion,
  and,
  cmp,
  or,
  showIf,
} from '../../helpers/builders';
import { getByName, polyfillDialog, queryAllByName } from '../../helpers/dom';

beforeAll(polyfillDialog);
enableAutoUnmount(afterEach);

function mountEditor(questions: Question[] = [], overrides: Partial<Omit<Form, 'questions'>> = {}) {
  const wrapper = mount(FormEditor, {
    props: {
      initialForm: aForm(questions, { status: 'draft', ...overrides }),
      saveStatus: 'saved',
    },
    global: { stubs: { RouterLink: RouterLinkStub } },
    attachTo: document.body,
  });

  /** Último formulario emitido con `change`. */
  const current = (): Form => {
    const form = wrapper.emitted<[Form]>('change')?.at(-1)?.[0];
    if (!form) throw new Error('El editor no emitió ningún cambio');
    return form;
  };
  const click = (name: string | RegExp) => getByName(wrapper, name).trigger('click');
  const question = (id: string) => wrapper.get(`[data-question-id="${id}"]`);
  /** Abre el panel de la flecha de una pregunta y lo devuelve. */
  const openSettings = async (order: number, id: string) => {
    await click(`Opciones de la pregunta ${order}`);
    return question(id);
  };
  return { wrapper, current, click, question, openSettings };
}

describe('FormEditor', () => {
  describe('datos del formulario', () => {
    it('no emite cambios al montarse', () => {
      const { wrapper } = mountEditor([aTextQuestion('q')]);

      expect(wrapper.emitted('change')).toBeUndefined();
    });

    it('edita el título y la descripción', async () => {
      const { wrapper, current } = mountEditor();

      await getByName(wrapper, 'Título del formulario').setValue('Encuesta');
      await getByName(wrapper, 'Descripción del formulario').setValue('Detalle');

      expect(current()).toMatchObject({ title: 'Encuesta', description: 'Detalle' });
    });
  });

  describe('agregar preguntas', () => {
    it('el botón del final despliega los cinco tipos', async () => {
      const { wrapper, click } = mountEditor();
      expect(wrapper.find('[role="menu"]').exists()).toBe(false);

      await click('Agregar pregunta');

      expect(wrapper.findAll('[role="menuitem"]').map((item) => item.text())).toEqual([
        'Texto',
        'Selección única',
        'Selección múltiple',
        'Escala',
        'Fecha',
      ]);
    });

    it('al elegir un tipo agrega la pregunta al final, cierra el menú y enfoca el enunciado', async () => {
      const { wrapper, current, click } = mountEditor([aTextQuestion('q')]);

      await click('Agregar pregunta');
      await click('Selección única');

      expect(current().questions.map((q) => q.type)).toEqual(['text', 'singleChoice']);
      expect(wrapper.find('[role="menu"]').exists()).toBe(false);
      expect(document.activeElement).toBe(getByName(wrapper, 'Pregunta 2').element);
    });

    it('Escape cierra el menú y devuelve el foco al botón', async () => {
      const { wrapper, click } = mountEditor();
      await click('Agregar pregunta');

      await wrapper.get('[role="menu"]').trigger('keydown', { key: 'Escape' });

      expect(wrapper.find('[role="menu"]').exists()).toBe(false);
      expect(document.activeElement).toBe(getByName(wrapper, 'Agregar pregunta').element);
    });

    it('inserta una pregunta entre otras dos', async () => {
      const { current, click } = mountEditor([aTextQuestion('a'), aTextQuestion('b')]);

      await click('Insertar pregunta entre la 1 y la 2');
      await click('Fecha');

      expect(current().questions.map((q) => q.type)).toEqual(['text', 'date', 'text']);
    });

    it('solo ofrece insertar entre preguntas', () => {
      const { wrapper } = mountEditor([aTextQuestion('a'), aTextQuestion('b'), aTextQuestion('c')]);

      expect(queryAllByName(wrapper, /^Insertar pregunta/)).toHaveLength(2);
    });
  });

  describe('editar una pregunta', () => {
    it('edita el enunciado', async () => {
      const { wrapper, current } = mountEditor([aTextQuestion('q')]);

      await getByName(wrapper, 'Pregunta 1').setValue('¿Cómo estás?');

      expect(current().questions[0]?.text).toBe('¿Cómo estás?');
    });

    it('la casilla Opcional refleja y cambia la obligatoriedad', async () => {
      const { wrapper, current } = mountEditor([aTextQuestion('q', { required: true })]);
      const checkbox = getByName(wrapper, 'Opcional');
      expect((checkbox.element as HTMLInputElement).checked).toBe(false);

      await checkbox.setValue(true);

      expect(current().questions[0]?.required).toBe(false);
    });

    it('edita, agrega y elimina opciones', async () => {
      const { wrapper, current, click } = mountEditor([aSingleChoiceQuestion('q', ['a', 'b'])]);

      await getByName(wrapper, 'Opción 1').setValue('Sí');
      await click('Agregar opción');
      await click('Eliminar opción 2');

      expect(current().questions[0]).toMatchObject({
        options: [
          { id: 'a', text: 'Sí', order: 1 },
          { text: '', order: 2 },
        ],
      });
    });

    it('Enter en una opción agrega otra debajo y la enfoca', async () => {
      const { wrapper, current } = mountEditor([aSingleChoiceQuestion('q', ['a', 'b'])]);

      await getByName(wrapper, 'Opción 1').trigger('keydown', { key: 'Enter' });

      expect(current().questions[0]).toMatchObject({
        options: [{ id: 'a' }, { text: '' }, { id: 'b' }],
      });
      expect(document.activeElement).toBe(getByName(wrapper, 'Opción 2').element);
    });

    it('Retroceso en una opción vacía la elimina y enfoca la anterior', async () => {
      const { wrapper, current, click } = mountEditor([aSingleChoiceQuestion('q', ['a', 'b'])]);
      await click('Agregar opción');

      await getByName(wrapper, 'Opción 3').trigger('keydown', { key: 'Backspace' });

      expect(current().questions[0]).toMatchObject({ options: [{ id: 'a' }, { id: 'b' }] });
      expect(document.activeElement).toBe(getByName(wrapper, 'Opción 2').element);
    });

    it('un límite de la escala vacío no se guarda y al salir recupera su valor', async () => {
      const { wrapper } = mountEditor([aScaleQuestion('q')]);
      const field = getByName(wrapper, 'hasta');

      await field.setValue('');
      expect(wrapper.emitted('change')).toBeUndefined();

      await field.trigger('blur');
      expect((field.element as HTMLInputElement).value).toBe('5');
    });

    it('cambia entre selección única y múltiple sin perder las opciones', async () => {
      const { current, click } = mountEditor([aSingleChoiceQuestion('q', ['a', 'b'])]);

      await click('Cambiar a selección múltiple');
      expect(current().questions).toEqual([aMultipleChoiceQuestion('q', ['a', 'b'])]);

      await click('Cambiar a selección única');
      expect(current().questions).toEqual([aSingleChoiceQuestion('q', ['a', 'b'])]);
    });

    it('solo las preguntas de opciones ofrecen cambiar de tipo', () => {
      const { wrapper } = mountEditor([
        aTextQuestion('a'),
        aScaleQuestion('b'),
        aDateQuestion('c'),
      ]);

      expect(queryAllByName(wrapper, /^Cambiar a/)).toEqual([]);
    });
  });

  describe('eliminar una pregunta', () => {
    it('pide confirmación antes de eliminar', async () => {
      const { wrapper, current, click } = mountEditor([aTextQuestion('a'), aTextQuestion('b')]);

      await click('Eliminar pregunta 1');
      expect(wrapper.find('dialog[open]').exists()).toBe(true);
      expect(wrapper.emitted('change')).toBeUndefined();

      await getByName(wrapper.get('dialog[open]'), 'Eliminar').trigger('click');
      expect(current().questions.map((q) => q.id)).toEqual(['b']);
      expect(wrapper.find('dialog[open]').exists()).toBe(false);
    });

    it('Cancelar no elimina nada', async () => {
      const { wrapper, click } = mountEditor([aTextQuestion('a')]);
      await click('Eliminar pregunta 1');

      await getByName(wrapper.get('dialog[open]'), 'Cancelar').trigger('click');

      expect(wrapper.find('dialog[open]').exists()).toBe(false);
      expect(wrapper.emitted('change')).toBeUndefined();
    });

    it('avisa qué preguntas perderán condiciones', async () => {
      const { wrapper, click } = mountEditor([
        aTextQuestion('a'),
        aTextQuestion('b', {
          text: '¿Por qué?',
          visibility: showIf(cmp('a', 'isAnswered')),
        }),
        aTextQuestion('c'),
      ]);

      await click('Eliminar pregunta 1');

      const text = wrapper.get('dialog[open]').text();
      expect(text).toContain('2. ¿Por qué?');
      expect(text).not.toContain('3. Pregunta c');
    });
  });

  describe('reordenar', () => {
    it('el asa mueve la pregunta con las flechas, conserva el foco y anuncia el cambio', async () => {
      const { wrapper, current } = mountEditor([aTextQuestion('a'), aTextQuestion('b')]);

      await getByName(wrapper, 'Mover pregunta 1').trigger('keydown', { key: 'ArrowDown' });

      expect(current().questions.map((q) => q.id)).toEqual(['b', 'a']);
      expect(document.activeElement).toBe(getByName(wrapper, 'Mover pregunta 2').element);
      expect(wrapper.get('[aria-live]').text()).toContain('posición 2 de 2');
    });
  });

  describe('reglas de visibilidad', () => {
    const source = () => aSingleChoiceQuestion('a', ['yes', 'no'], { text: '¿Asististe?' });

    it('el panel empieza cerrado', () => {
      const { wrapper } = mountEditor([source(), aTextQuestion('b')]);

      const toggle = getByName(wrapper, 'Opciones de la pregunta 2');
      expect(toggle.attributes('aria-expanded')).toBe('false');
      expect(queryAllByName(wrapper, 'Agregar condición')).toEqual([]);
    });

    it('la primera pregunta no admite reglas y explica por qué', async () => {
      const { openSettings } = mountEditor([source(), aTextQuestion('b')]);

      const panel = await openSettings(1, 'a');

      expect(queryAllByName(panel, 'Agregar condición')).toEqual([]);
      expect(panel.text()).toContain('La primera pregunta siempre se muestra');
    });

    it('crea una regla sobre una pregunta anterior', async () => {
      const { wrapper, current, click, openSettings } = mountEditor([source(), aTextQuestion('b')]);
      await openSettings(2, 'b');

      await click('Agregar condición');
      await getByName(wrapper, 'Valor de la condición 1').setValue('yes');

      expect(current().questions[1]?.visibility).toEqual(showIf(and(cmp('a', 'equals', 'yes'))));
    });

    it('identifica preguntas y opciones por número y texto, y solo ofrece preguntas anteriores', async () => {
      const { wrapper, openSettings } = mountEditor([
        source(),
        aTextQuestion('b', { visibility: showIf(and(cmp('a', 'equals', 'yes'))) }),
        aTextQuestion('c'),
      ]);
      await openSettings(2, 'b');

      const labels = (name: string) =>
        getByName(wrapper, name)
          .findAll('option:not([disabled])')
          .map((option) => option.text());

      expect(labels('Pregunta de la condición 1')).toEqual(['1. ¿Asististe?']);
      expect(labels('Valor de la condición 1')).toEqual(['1. Opción yes', '2. Opción no']);
    });

    it('cambia la acción, la lógica y el operador', async () => {
      const { wrapper, current, openSettings } = mountEditor([
        source(),
        aTextQuestion('b', {
          visibility: showIf(and(cmp('a', 'equals', 'yes'), cmp('a', 'isAnswered'))),
        }),
      ]);
      await openSettings(2, 'b');

      await getByName(wrapper, 'Acción').setValue('hide');
      await getByName(wrapper, 'Condiciones necesarias').setValue('or');
      await getByName(wrapper, 'Comparación de la condición 1').setValue('in');

      expect(current().questions[1]?.visibility).toEqual({
        action: 'hide',
        condition: or(cmp('a', 'in', ['yes']), cmp('a', 'isAnswered')),
      });
    });

    it('al cambiar la pregunta de origen reinicia la comparación', async () => {
      const { wrapper, current, openSettings } = mountEditor([
        source(),
        aScaleQuestion('b'),
        aTextQuestion('c', { visibility: showIf(and(cmp('a', 'equals', 'yes'))) }),
      ]);
      await openSettings(3, 'c');

      await getByName(wrapper, 'Pregunta de la condición 1').setValue('b');

      expect(current().questions[2]?.visibility).toEqual(showIf(and(cmp('b', 'equals'))));
    });

    it('al eliminar la última condición elimina la regla', async () => {
      const { current, click, openSettings } = mountEditor([
        source(),
        aTextQuestion('b', { visibility: showIf(cmp('a', 'isAnswered')) }),
      ]);
      await openSettings(2, 'b');

      await click('Eliminar condición 1');

      expect(current().questions[1]).not.toHaveProperty('visibility');
    });

    it('señala el error en la condición exacta', async () => {
      const { question, openSettings } = mountEditor([
        source(),
        aTextQuestion('b', {
          visibility: showIf(and(cmp('a', 'equals', 'yes'), cmp('a', 'equals'))),
        }),
      ]);
      await openSettings(2, 'b');

      const rows = question('b').findAll('ol > li');
      expect(rows.map((row) => row.text().includes('Completa el valor'))).toEqual([false, true]);
    });

    it('marca varias opciones y conserva su orden', async () => {
      const { wrapper, current, openSettings } = mountEditor([
        source(),
        aTextQuestion('b', { visibility: showIf(and(cmp('a', 'in', ['no']))) }),
      ]);
      await openSettings(2, 'b');

      await getByName(wrapper, '1. Opción yes').setValue(true);

      expect(current().questions[1]?.visibility).toEqual(
        showIf(and(cmp('a', 'in', ['yes', 'no']))),
      );
    });

    it('una regla con grupos anidados no se edita, pero se puede quitar', async () => {
      const { current, click, openSettings } = mountEditor([
        source(),
        aTextQuestion('b', { visibility: showIf(and(or(cmp('a', 'isAnswered')))) }),
      ]);
      const panel = await openSettings(2, 'b');
      expect(queryAllByName(panel, 'Agregar condición')).toEqual([]);

      await click('Quitar regla');

      expect(current().questions[1]).not.toHaveProperty('visibility');
    });

    it('con el panel cerrado indica qué preguntas son condicionales', () => {
      const { question } = mountEditor([
        source(),
        aTextQuestion('b', { visibility: showIf(cmp('a', 'isAnswered')) }),
      ]);

      expect(question('a').text()).not.toContain('Condicional');
      expect(question('b').text()).toContain('Condicional');
    });

    it('muestra el error de una regla rota aunque el panel esté cerrado', async () => {
      const { wrapper, question } = mountEditor([
        source(),
        aTextQuestion('b', { visibility: showIf(cmp('a', 'isAnswered')) }),
      ]);

      await getByName(wrapper, 'Mover pregunta 2').trigger('keydown', { key: 'ArrowUp' });

      expect(question('b').text()).toContain('depende de una pregunta que está más adelante');
    });
  });

  describe('publicación', () => {
    it('publica un formulario válido y bloquea la edición', async () => {
      const { wrapper, current, click } = mountEditor([aTextQuestion('q')]);

      await click('Publicar');

      expect(current().status).toBe('published');
      expect(getByName(wrapper, 'Pregunta 1').element.matches(':disabled')).toBe(true);
      expect(getByName(wrapper, 'Ver formulario').exists()).toBe(true);

      await click('Volver a borrador');

      expect(current().status).toBe('draft');
      expect(getByName(wrapper, 'Pregunta 1').element.matches(':disabled')).toBe(false);
    });

    it('si hay errores los muestra y no publica', async () => {
      const { wrapper, click } = mountEditor([aTextQuestion('q', { text: '' })], { title: '' });

      await click('Publicar');

      expect(wrapper.emitted('change')).toBeUndefined();
      expect(wrapper.text()).toContain('Escribe un título.');
      expect(wrapper.text()).toContain('Escribe la pregunta.');
      expect(document.activeElement).toBe(getByName(wrapper, 'Título del formulario').element);
    });
  });

  describe('estado del guardado', () => {
    it('lo muestra y permite reintentar si falla', async () => {
      const { wrapper, click } = mountEditor();
      expect(wrapper.text()).toContain('Guardado');

      await wrapper.setProps({ saveStatus: 'failed' });
      await click('Reintentar');

      expect(wrapper.emitted('retrySave')).toHaveLength(1);
    });
  });
});
