/**
 * Mensajes en español para los errores de respuesta del dominio. El dominio solo entrega
 * códigos y parámetros; aquí se decide cómo se le explica cada error a quien responde.
 */
import type { AnswerError, Question } from '@/domain';

/** Mensaje para mostrar bajo la pregunta. Se adapta al tipo de pregunta y a sus parámetros. */
export function errorMessage(error: AnswerError, question: Question): string {
  void error;
  void question;
  throw new Error('No implementado');
}
