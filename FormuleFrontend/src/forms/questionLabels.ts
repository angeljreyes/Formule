/** Nombres con los que el editor se refiere a tipos de pregunta, preguntas y opciones. */
import type { QuestionType } from '@/domain';

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  text: 'Texto',
  singleChoice: 'Selección única',
  multipleChoice: 'Selección múltiple',
  scale: 'Escala',
  date: 'Fecha',
};

/** Longitud máxima del texto en menús, sin contar el número. */
export const MAX_LABEL_LENGTH = 40;

/**
 * Etiqueta de una pregunta u opción en un menú: su número y su texto, en una sola línea y truncado
 * si es largo. "2. ¿Qué sesiones te perdiste?", "3. Sin texto".
 */
export function numberedLabel(item: { order: number; text: string }): string {
  // Se recorta por caracteres completos, no por unidades UTF-16, para no partir emojis.
  const characters = [...item.text.trim().replace(/\s+/g, ' ')];
  const text =
    characters.length > MAX_LABEL_LENGTH
      ? `${characters
          .slice(0, MAX_LABEL_LENGTH - 1)
          .join('')
          .trimEnd()}…`
      : characters.join('');
  return `${item.order}. ${text || 'Sin texto'}`;
}
