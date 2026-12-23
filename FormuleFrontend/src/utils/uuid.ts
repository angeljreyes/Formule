/**
 * Genera un UUID v7 (RFC 9562): 48 bits de tiempo Unix en milisegundos y el resto aleatorio, por lo
 * que los ids creados en milisegundos distintos se ordenan por fecha de creación.
 */
export function uuidv7(now: number = Date.now()): string {
  // `getRandomValues` también existe fuera de contextos seguros, a diferencia de `randomUUID`.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const view = new DataView(bytes.buffer);
  view.setUint16(0, Math.floor(now / 2 ** 32));
  view.setUint32(2, now % 2 ** 32);
  view.setUint8(6, (view.getUint8(6) & 0x0f) | 0x70);
  view.setUint8(8, (view.getUint8(8) & 0x3f) | 0x80);

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
