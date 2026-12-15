/**
 * Mensajes en español para los errores de respuesta del dominio. El dominio solo entrega
 * códigos y parámetros; aquí se decide cómo se le explica cada error a quien responde.
 */
import type { AnswerError, IsoDate, Question } from '@/domain';

const REQUIRED_BY_TYPE: Record<Question['type'], string> = {
  text: 'Escribe una respuesta.',
  singleChoice: 'Elige una opción.',
  multipleChoice: 'Elige al menos una opción.',
  scale: 'Elige un valor de la escala.',
  date: 'Indica una fecha.',
};

const longDate = new Intl.DateTimeFormat('es', { dateStyle: 'long', timeZone: 'UTC' });

/** Formatea una fecha ISO `YYYY-MM-DD` como "15 de enero de 2027". */
export function formatIsoDate(date: IsoDate): string {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return longDate.format(new Date(Date.UTC(year, month - 1, day)));
}

/** "1 opción", "3 opciones". */
export function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Mensaje para mostrar bajo la pregunta. Se adapta al tipo de pregunta y a sus parámetros. */
export function errorMessage(error: AnswerError, question: Question): string {
  const params = error.params ?? {};
  const number = (key: string) => Number(params[key]);

  switch (error.code) {
    case 'required':
      return REQUIRED_BY_TYPE[question.type];
    case 'invalidType':
      return 'La respuesta no tiene un formato válido.';
    case 'tooShort':
      return `Escribe al menos ${countLabel(number('minLength'), 'carácter', 'caracteres')}.`;
    case 'tooLong':
      return `Escribe como máximo ${countLabel(number('maxLength'), 'carácter', 'caracteres')}.`;
    case 'invalidOption':
      return 'Elige una de las opciones disponibles.';
    case 'duplicateSelection':
      return 'Cada opción puede elegirse solo una vez.';
    case 'tooFewSelections':
      return `Elige al menos ${countLabel(number('minSelections'), 'opción', 'opciones')}.`;
    case 'tooManySelections':
      return `Elige como máximo ${countLabel(number('maxSelections'), 'opción', 'opciones')}.`;
    case 'outOfRange':
      return `Elige un valor entre ${params.min} y ${params.max}.`;
    case 'invalidStep':
      return `Elige un valor en saltos de ${params.step}.`;
    case 'invalidDate':
      return 'Escribe una fecha válida.';
    case 'dateOutOfRange':
      return dateRangeMessage(params.minDate, params.maxDate);
  }
}

function dateRangeMessage(minDate?: string | number, maxDate?: string | number): string {
  const min = typeof minDate === 'string' ? formatIsoDate(minDate) : undefined;
  const max = typeof maxDate === 'string' ? formatIsoDate(maxDate) : undefined;
  if (min && max) return `Elige una fecha entre el ${min} y el ${max}.`;
  if (min) return `Elige una fecha a partir del ${min}.`;
  if (max) return `Elige una fecha hasta el ${max}.`;
  return 'Elige una fecha dentro del rango permitido.';
}
