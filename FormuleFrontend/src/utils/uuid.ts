/**
 * Genera un UUID v7 (RFC 9562): 48 bits de tiempo Unix en milisegundos y el resto aleatorio, por lo
 * que los ids creados en milisegundos distintos se ordenan por fecha de creación.
 */
export function uuidv7(now: number = Date.now()): string {
  void now;
  throw new Error('No implementado');
}
