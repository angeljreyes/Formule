import { describe, expect, it } from 'vitest';

import { uuidv7 } from '@/utils/uuid';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('uuidv7', () => {
  it('tiene el formato, la versión y la variante de un UUID v7', () => {
    for (let i = 0; i < 200; i++) expect(uuidv7()).toMatch(UUID_V7);
  });

  it('codifica la fecha en los primeros 48 bits', () => {
    // Marca de tiempo del ejemplo de la RFC 9562, apéndice A.6.
    expect(uuidv7(0x017f22e279b0)).toMatch(/^017f22e2-79b0-7/);
  });

  it('se ordena por fecha de creación', () => {
    const ids = [1, 255, 256, 1_700_000_000_000, 1_700_000_000_001].map((now) => uuidv7(now));

    expect([...ids].sort()).toEqual(ids);
  });

  it('no se repite dentro del mismo milisegundo', () => {
    const ids = Array.from({ length: 1000 }, () => uuidv7(1_700_000_000_000));

    expect(new Set(ids).size).toBe(ids.length);
  });
});
