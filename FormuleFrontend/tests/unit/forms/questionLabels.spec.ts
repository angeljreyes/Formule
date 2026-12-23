import { describe, expect, it } from 'vitest';

import { MAX_LABEL_LENGTH, numberedLabel } from '@/forms/questionLabels';

describe('numberedLabel', () => {
  it('antepone el número al texto', () => {
    expect(numberedLabel({ order: 2, text: '¿Asististe?' })).toBe('2. ¿Asististe?');
  });

  it('no trunca un texto de la longitud máxima', () => {
    const text = 'a'.repeat(MAX_LABEL_LENGTH);

    expect(numberedLabel({ order: 1, text })).toBe(`1. ${text}`);
  });

  it('trunca un texto largo con puntos suspensivos, sin pasar del máximo', () => {
    const label = numberedLabel({ order: 1, text: 'a'.repeat(MAX_LABEL_LENGTH + 1) });

    expect(label).toBe(`1. ${'a'.repeat(MAX_LABEL_LENGTH - 1)}…`);
  });

  it('no deja un espacio antes de los puntos suspensivos', () => {
    const text = `${'a'.repeat(MAX_LABEL_LENGTH - 2)} bcd`;

    expect(numberedLabel({ order: 1, text })).toBe(`1. ${'a'.repeat(MAX_LABEL_LENGTH - 2)}…`);
  });

  it('no parte un emoji por la mitad', () => {
    expect(numberedLabel({ order: 1, text: '📷'.repeat(MAX_LABEL_LENGTH + 1) })).toBe(
      `1. ${'📷'.repeat(MAX_LABEL_LENGTH - 1)}…`,
    );
  });

  it('une los saltos de línea y espacios repetidos', () => {
    expect(numberedLabel({ order: 1, text: ' Hola\n  mundo ' })).toBe('1. Hola mundo');
  });

  it.each(['', '   '])('indica que no hay texto (%j)', (text) => {
    expect(numberedLabel({ order: 3, text })).toBe('3. Sin texto');
  });
});
