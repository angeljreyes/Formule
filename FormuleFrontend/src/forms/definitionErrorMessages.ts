/** Mensajes en español para los errores de definición, dirigidos a quien edita el formulario. */
import type { DefinitionError } from '@/domain';

export function definitionErrorMessage(error: DefinitionError): string {
  void error;
  throw new Error('No implementado');
}
