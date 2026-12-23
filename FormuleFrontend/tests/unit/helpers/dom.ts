/** Utilidades para probar componentes a través de lo que percibe quien los usa. */
import type { DOMWrapper } from '@vue/test-utils';

/** Lo que comparten el componente montado y cualquiera de sus elementos. */
interface Root {
  findAll<T extends Element>(selector: string): DOMWrapper<T>[];
}

const INTERACTIVE =
  'button, a, input, textarea, select, [role="menuitem"], [role="button"], [contenteditable]';

/** Aproximación al nombre accesible: `aria-label`, etiqueta asociada o contenido de texto. */
function accessibleName(element: Element): string {
  const label = element.getAttribute('aria-label');
  const associated = (element as HTMLInputElement).labels?.[0]?.textContent;
  return (label ?? associated ?? element.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function queryAllByName(root: Root, name: string | RegExp): DOMWrapper<HTMLElement>[] {
  return root.findAll<HTMLElement>(INTERACTIVE).filter(({ element }) => {
    const actual = accessibleName(element);
    return typeof name === 'string' ? actual === name : name.test(actual);
  });
}

/** El único control con ese nombre accesible. Falla si no hay ninguno o hay varios. */
export function getByName(root: Root, name: string | RegExp): DOMWrapper<HTMLElement> {
  const matches = queryAllByName(root, name);
  const [match] = matches;
  if (!match || matches.length > 1) {
    throw new Error(`Se esperaba un control llamado ${String(name)} y hay ${matches.length}`);
  }
  return match;
}

/** jsdom no implementa `showModal` ni `close`: versión mínima basada en el atributo `open`. */
export function polyfillDialog(): void {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(returnValue?: string) {
    if (!this.hasAttribute('open')) return;
    if (returnValue !== undefined) this.returnValue = returnValue;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}
