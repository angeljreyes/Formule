import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '@/App.vue';
import { readAllForms, writeForm } from '@/services/formStorage';
import router from '@/router';
import { aForm, aTextQuestion } from '../helpers/builders';
import { getByName, polyfillDialog } from '../helpers/dom';

polyfillDialog();
enableAutoUnmount(afterEach);

beforeEach(async () => {
  localStorage.clear();
  // Punto de partida neutro: el router es único para toda la aplicación.
  await router.replace('/forms/cerrado');
});
afterEach(() => vi.restoreAllMocks());

const mountApp = () => mount(App, { global: { plugins: [router] }, attachTo: document.body });
const currentRoute = () => router.currentRoute.value;

describe('rutas', () => {
  it('la raíz lleva a la lista de formularios', async () => {
    await router.push('/');

    expect(currentRoute().fullPath).toBe('/forms');
  });

  it('/forms lista los formularios guardados', async () => {
    writeForm(aForm([aTextQuestion('q')], { id: 'f1', title: 'Mi encuesta' }));
    const app = mountApp();

    await router.push('/forms');

    await vi.waitFor(() => expect(app.text()).toContain('Mi encuesta'), 2000);
  });

  it('/forms/new crea un formulario y abre su edición sin quedar en el historial', async () => {
    await router.push('/forms');
    const replace = vi.spyOn(router, 'replace');
    const app = mountApp();

    await router.push('/forms/new');
    await vi.waitFor(() => expect(currentRoute().fullPath).toMatch(/\/edit$/), 2000);

    const [form, ...others] = readAllForms();
    expect(others).toEqual([]);
    expect(currentRoute().fullPath).toBe(`/forms/${form?.id}/edit`);
    expect(replace).toHaveBeenCalledTimes(1);
    await vi.waitFor(
      () => expect(getByName(app, 'Título del formulario').exists()).toBe(true),
      2000,
    );
  });

  it('/forms/new avisa si no se puede guardar', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Sin espacio', 'QuotaExceededError');
    });
    const app = mountApp();

    await router.push('/forms/new');

    await vi.waitFor(() => expect(getByName(app, 'Reintentar').exists()).toBe(true), 2000);
    expect(currentRoute().fullPath).toBe('/forms/new');
  });

  it('guarda los cambios al salir del editor', async () => {
    writeForm(aForm([aTextQuestion('q')], { id: 'f1', status: 'draft' }));
    const app = mountApp();
    await router.push('/forms/f1/edit');
    await vi.waitFor(
      () => expect(getByName(app, 'Título del formulario').exists()).toBe(true),
      2000,
    );

    await getByName(app, 'Título del formulario').setValue('Cambiado');
    await router.push('/forms');

    expect(readAllForms()).toMatchObject([{ title: 'Cambiado' }]);
  });

  it('los formularios de ejemplo no se pueden editar', async () => {
    const app = mountApp();

    await router.push('/forms/demo/edit');

    await vi.waitFor(() => expect(app.text()).toContain('No encontramos este formulario'), 2000);
  });
});
