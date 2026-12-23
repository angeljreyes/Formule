import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createForm,
  fetchEditableForm,
  fetchForm,
  listForms,
  saveForm,
} from '@/services/formService';
import { readForm } from '@/services/formStorage';
import { aForm, aTextQuestion } from '../helpers/builders';

/** Espera la promesa adelantando la demora simulada de la red. */
async function settle<T>(promise: Promise<T>): Promise<T> {
  await vi.runAllTimersAsync();
  return promise;
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: new Date('2026-12-22T12:00:00Z') });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('createForm', () => {
  it('guarda un borrador vacío con un UUID v7', async () => {
    const form = await settle(createForm());

    expect(form).toMatchObject({ title: '', status: 'draft', questions: [] });
    expect(form.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(readForm(form.id)).toEqual(form);
  });

  it('rechaza la promesa si no se puede guardar', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Sin espacio', 'QuotaExceededError');
    });

    await Promise.all([
      expect(createForm()).rejects.toThrow('Sin espacio'),
      vi.runAllTimersAsync(),
    ]);
  });
});

describe('saveForm', () => {
  it('escribe antes de ceder el control, para alcanzar a guardar al cerrar la página', () => {
    const form = aForm([aTextQuestion('q')], { id: 'f1' });

    void saveForm(form);

    expect(readForm('f1')).toEqual(form);
  });
});

describe('fetchForm', () => {
  it('devuelve un formulario guardado', async () => {
    const form = aForm([aTextQuestion('q')], { id: 'f1' });
    await settle(saveForm(form));

    expect(await settle(fetchForm('f1'))).toEqual(form);
  });

  it('sigue devolviendo los formularios de ejemplo', async () => {
    expect(await settle(fetchForm('demo'))).toMatchObject({ id: 'demo' });
  });

  it('devuelve null si no existe', async () => {
    expect(await settle(fetchForm('nada'))).toBeNull();
  });
});

describe('fetchEditableForm', () => {
  it('devuelve un formulario guardado', async () => {
    const form = aForm([], { id: 'f1' });
    await settle(saveForm(form));

    expect(await settle(fetchEditableForm('f1'))).toEqual(form);
  });

  it.each(['demo', 'cerrado', 'nada'])('devuelve null para %s', async (id) => {
    expect(await settle(fetchEditableForm(id))).toBeNull();
  });
});

describe('listForms', () => {
  it('lista los propios del más reciente al más antiguo y luego los de ejemplo', async () => {
    const first = await settle(createForm());
    vi.advanceTimersByTime(1000);
    const second = await settle(createForm());
    await settle(saveForm({ ...first, title: 'Primero', status: 'published' }));

    expect(await settle(listForms())).toEqual([
      { id: second.id, title: '', status: 'draft', sample: false },
      { id: first.id, title: 'Primero', status: 'published', sample: false },
      expect.objectContaining({ id: 'demo', sample: true }),
      expect.objectContaining({ id: 'cerrado', status: 'closed', sample: true }),
    ]);
  });
});
