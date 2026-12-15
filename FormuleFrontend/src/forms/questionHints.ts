/**
 * Pistas que explican las restricciones de una pregunta antes de responderla, para que quien
 * responde no tenga que descubrirlas a través de errores.
 */
import type { Question } from '@/domain';
import { countLabel, formatIsoDate } from './errorMessages';

/** Pista bajo el enunciado, o `undefined` si la pregunta no tiene restricciones que explicar. */
export function questionHint(question: Question): string | undefined {
  switch (question.type) {
    case 'text':
      return question.minLength === undefined
        ? undefined
        : `Mínimo ${countLabel(question.minLength, 'carácter', 'caracteres')}.`;
    case 'multipleChoice': {
      const { minSelections: min, maxSelections: max } = question;
      if (min !== undefined && max !== undefined) {
        return min === max
          ? `Elige ${countLabel(min, 'opción', 'opciones')}.`
          : `Elige entre ${min} y ${countLabel(max, 'opción', 'opciones')}.`;
      }
      if (min !== undefined) return `Elige al menos ${countLabel(min, 'opción', 'opciones')}.`;
      if (max !== undefined) return `Elige hasta ${countLabel(max, 'opción', 'opciones')}.`;
      return 'Puedes elegir varias.';
    }
    case 'date': {
      const { minDate, maxDate } = question;
      if (minDate && maxDate) {
        return `Entre el ${formatIsoDate(minDate)} y el ${formatIsoDate(maxDate)}.`;
      }
      if (minDate) return `A partir del ${formatIsoDate(minDate)}.`;
      if (maxDate) return `Hasta el ${formatIsoDate(maxDate)}.`;
      return undefined;
    }
    case 'singleChoice':
    case 'scale':
      return undefined;
  }
}
