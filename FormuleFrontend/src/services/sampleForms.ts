/**
 * Formularios de prueba mientras no existe el backend. `demo` usa los cinco tipos de pregunta y
 * reglas condicionales, incluida una cascada (si se oculta `satisfaction`, también se oculta
 * `improvements`).
 */
import type { Form } from '@/domain';

const demo: Form = {
  id: 'demo',
  title: 'Evaluación del taller de fotografía urbana',
  description:
    'Cuéntanos cómo te fue en el taller. Tus respuestas nos ayudan a preparar la próxima edición. Toma unos 3 minutos.',
  status: 'published',
  questions: [
    {
      id: 'attendance',
      type: 'singleChoice',
      text: '¿Asististe al taller completo?',
      required: true,
      order: 1,
      options: [
        { id: 'all', text: 'Sí, a todas las sesiones', order: 1 },
        { id: 'some', text: 'Solo a algunas sesiones', order: 2 },
        { id: 'none', text: 'No pude asistir', order: 3 },
      ],
    },
    {
      id: 'missedSessions',
      type: 'multipleChoice',
      text: '¿Qué sesiones te perdiste?',
      required: true,
      order: 2,
      minSelections: 1,
      options: [
        { id: 'light', text: 'Luz natural en la ciudad', order: 1 },
        { id: 'street', text: 'Retrato callejero', order: 2 },
        { id: 'night', text: 'Fotografía nocturna', order: 3 },
        { id: 'editing', text: 'Edición y revelado', order: 4 },
      ],
      visibility: {
        action: 'show',
        condition: {
          kind: 'comparison',
          questionId: 'attendance',
          operator: 'equals',
          value: 'some',
        },
      },
    },
    {
      id: 'absenceReason',
      type: 'text',
      text: '¿Qué te impidió asistir?',
      description: 'Nos sirve para elegir mejores horarios y lugares.',
      required: false,
      order: 3,
      multiline: true,
      maxLength: 500,
      visibility: {
        action: 'show',
        condition: {
          kind: 'comparison',
          questionId: 'attendance',
          operator: 'equals',
          value: 'none',
        },
      },
    },
    {
      id: 'satisfaction',
      type: 'scale',
      text: '¿Qué tan satisfecho quedaste con el taller?',
      required: true,
      order: 4,
      min: 1,
      max: 5,
      step: 1,
      minLabel: 'Nada',
      maxLabel: 'Muchísimo',
      visibility: {
        action: 'hide',
        condition: {
          kind: 'comparison',
          questionId: 'attendance',
          operator: 'equals',
          value: 'none',
        },
      },
    },
    {
      id: 'improvements',
      type: 'text',
      text: '¿Qué podríamos mejorar?',
      description: 'Cuéntanos qué cambiarías para que la experiencia sea mejor.',
      required: true,
      order: 5,
      multiline: true,
      minLength: 10,
      maxLength: 500,
      visibility: {
        action: 'show',
        condition: {
          kind: 'comparison',
          questionId: 'satisfaction',
          operator: 'lessThanOrEqual',
          value: 3,
        },
      },
    },
    {
      id: 'topics',
      type: 'multipleChoice',
      text: '¿Qué temas te gustaría ver en un próximo taller?',
      required: false,
      order: 6,
      maxSelections: 3,
      options: [
        { id: 'composition', text: 'Composición', order: 1 },
        { id: 'film', text: 'Fotografía analógica', order: 2 },
        { id: 'editing', text: 'Edición avanzada', order: 3 },
        { id: 'documentary', text: 'Fotografía documental', order: 4 },
        { id: 'mobile', text: 'Fotografía con el teléfono', order: 5 },
      ],
    },
    {
      id: 'weeklyHours',
      type: 'scale',
      text: '¿Cuántas horas a la semana dedicas a editar tus fotos?',
      required: false,
      order: 7,
      min: 0,
      max: 40,
      step: 1,
      minLabel: '0 horas',
      maxLabel: '40 horas',
      visibility: {
        action: 'show',
        condition: {
          kind: 'comparison',
          questionId: 'topics',
          operator: 'includes',
          value: 'editing',
        },
      },
    },
    {
      id: 'recommendation',
      type: 'scale',
      text: '¿Qué tan probable es que recomiendes el taller a alguien?',
      required: true,
      order: 8,
      min: 0,
      max: 10,
      step: 1,
      minLabel: 'Nada probable',
      maxLabel: 'Muy probable',
    },
    {
      id: 'nextSession',
      type: 'date',
      text: '¿Qué fecha te acomoda para la próxima sesión?',
      description: 'La próxima edición será entre enero y marzo de 2027.',
      required: false,
      order: 9,
      minDate: '2027-01-15',
      maxDate: '2027-03-31',
    },
    {
      id: 'name',
      type: 'text',
      text: 'Tu nombre',
      description: 'Solo si quieres que te contactemos.',
      required: false,
      order: 10,
      maxLength: 80,
    },
  ],
};

const closed: Form = {
  id: 'cerrado',
  title: 'Inscripción al taller de retrato',
  status: 'closed',
  questions: [{ id: 'name', type: 'text', text: 'Tu nombre', required: true, order: 1 }],
};

export const sampleForms: readonly Form[] = [demo, closed];
