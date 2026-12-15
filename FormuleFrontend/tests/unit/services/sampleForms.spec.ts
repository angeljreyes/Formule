import { describe, expect, it } from 'vitest';

import { validateFormDefinition } from '@/domain';
import { sampleForms } from '@/services/sampleForms';

describe('sampleForms', () => {
  it.each(sampleForms.map((form) => [form.id, form] as const))(
    'el formulario %s tiene una definición válida',
    (_id, form) => {
      expect(validateFormDefinition(form)).toEqual([]);
    },
  );

  it('los ids de los formularios son únicos', () => {
    const ids = sampleForms.map((form) => form.id);

    expect(new Set(ids).size).toBe(ids.length);
  });
});
