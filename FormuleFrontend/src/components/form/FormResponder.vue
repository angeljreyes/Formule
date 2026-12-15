<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue';
import { useFormFill } from '@/composables/useFormFill';
import { isAnswered, type Form, type QuestionId, type Submission } from '@/domain';
import QuestionField from './QuestionField.vue';

const { form, submitting = false } = defineProps<{
  form: Form;
  submitting?: boolean;
  /** El último envío falló por un problema de red o del servidor. */
  submitFailed?: boolean;
}>();
const emit = defineEmits<{ submit: [submission: Submission] }>();

const { state, answers, shownErrors, setAnswer, leave, submit } = useFormFill(() => form);
const root = useTemplateRef<HTMLFormElement>('root');

/** Hubo un intento de envío rechazado por errores: se muestra el resumen sobre el botón. */
const rejected = shallowRef(false);
const shownErrorCount = computed(() => Object.keys(shownErrors.value).length);
const errorSummary = computed(() => {
  if (!rejected.value || shownErrorCount.value === 0) return '';
  return shownErrorCount.value === 1
    ? 'Revisa la pregunta marcada antes de enviar.'
    : `Revisa las ${shownErrorCount.value} preguntas marcadas antes de enviar.`;
});

const progressLabel = computed(() => {
  const { answered, total } = state.value.progress;
  return `${answered} de ${total} ${total === 1 ? 'respondida' : 'respondidas'}`;
});

/** Estado de cada nodo del riel: con error, respondida o pendiente. */
function railState(questionId: QuestionId): 'error' | 'answered' | 'pending' {
  if (shownErrors.value[questionId]) return 'error';
  const question = state.value.visibleQuestions.find((candidate) => candidate.id === questionId);
  return question && isAnswered(question, answers.value[questionId]) ? 'answered' : 'pending';
}

async function onSubmit() {
  if (form.status !== 'published' || submitting) return;
  const result = submit();
  if (result.ok) {
    rejected.value = false;
    emit('submit', result.submission);
    return;
  }
  rejected.value = true;
  const [firstInvalidId] = result.invalidQuestionIds;
  if (firstInvalidId !== undefined) {
    await nextTick();
    focusQuestion(firstInvalidId);
  }
}

function focusQuestion(questionId: QuestionId) {
  const item = root.value?.querySelector<HTMLElement>(
    `[data-question-id="${CSS.escape(questionId)}"]`,
  );
  if (!item) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  item.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  item.querySelector<HTMLElement>('input:not(:disabled), textarea')?.focus({ preventScroll: true });
}
</script>

<template>
  <form ref="root" class="responder" novalidate @submit.prevent="onSubmit">
    <header class="responder-header">
      <h1 class="responder-title">{{ form.title }}</h1>
      <p v-if="form.description" class="responder-description">{{ form.description }}</p>
    </header>

    <TransitionGroup tag="ol" name="question" class="thread">
      <li
        v-for="question in state.visibleQuestions"
        :key="question.id"
        class="thread-item"
        :class="`thread-item--${railState(question.id)}`"
        :data-question-id="question.id"
      >
        <span class="thread-node" aria-hidden="true"></span>
        <QuestionField
          :question="question"
          :model-value="answers[question.id]"
          :errors="shownErrors[question.id]"
          @update:model-value="setAnswer(question.id, $event)"
          @leave="leave(question.id)"
        />
      </li>
    </TransitionGroup>

    <footer class="responder-footer">
      <div class="responder-messages">
        <p class="responder-progress">{{ progressLabel }}</p>
        <p v-if="errorSummary" class="responder-alert" role="alert">{{ errorSummary }}</p>
        <p v-else-if="submitFailed && !submitting" class="responder-alert" role="alert">
          No pudimos enviar tus respuestas. Revisa tu conexión e inténtalo de nuevo.
        </p>
      </div>
      <button type="submit" class="button-primary" :disabled="submitting">
        {{ submitting ? 'Enviando…' : 'Enviar respuestas' }}
      </button>
    </footer>
  </form>
</template>

<style scoped>
.responder {
  /* Distancia entre el borde del riel y el texto de las preguntas. */
  --rail-gutter: 2.75rem;
  /* Centro horizontal del riel y centro vertical del nodo (primera línea del enunciado). */
  --rail-x: 0.6rem;
  --node-y: 0.85rem;
  --node-size: 0.7rem;
  --question-gap: 3.5rem;

  padding-inline-start: var(--rail-gutter);
}

.responder-header {
  margin-bottom: 4rem;
}

.responder-title {
  max-width: 18ch;
  font-family: var(--font-display);
  font-size: clamp(2.15rem, 1.4rem + 2.6vw, 3.05rem);
  font-weight: 640;
  font-variation-settings: 'opsz' 96;
  line-height: 1.06;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.responder-description {
  max-width: 34em;
  margin-top: 1.1rem;
  color: var(--subtext);
  font-size: 1.0625rem;
  line-height: 1.65;
}

/* Riel: cada pregunta tiene un nodo y un tramo que baja hasta el nodo siguiente. */
.thread {
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
}

.thread-item {
  position: relative;
  padding-bottom: var(--question-gap);
}

.thread-item::before {
  content: '';
  position: absolute;
  top: calc(var(--node-y) + var(--node-size) / 2 + 0.35rem);
  bottom: calc(-1 * var(--node-y) + var(--node-size) / 2 + 0.35rem);
  left: calc(var(--rail-x) - var(--rail-gutter) - 0.75px);
  width: 1.5px;
  border-radius: 1px;
  background: var(--rail);
  transition: background-color 250ms ease;
}

.thread-item:last-child::before {
  display: none;
}

.thread-item--answered::before {
  background: color-mix(in oklab, var(--mauve) 45%, var(--rail));
}

.thread-node {
  position: absolute;
  top: calc(var(--node-y) - var(--node-size) / 2);
  left: calc(var(--rail-x) - var(--rail-gutter) - var(--node-size) / 2);
  width: var(--node-size);
  height: var(--node-size);
  border: 1.5px solid var(--overlay);
  border-radius: 50%;
  background: var(--base);
  transition:
    background-color 200ms ease,
    border-color 200ms ease,
    transform 200ms var(--ease-out);
}

.thread-item--answered .thread-node {
  border-color: var(--mauve);
  background: var(--mauve);
}

.thread-item--error .thread-node {
  border-color: var(--red);
  transform: scale(1.15);
}

/* Preguntas condicionales que aparecen y desaparecen. */
.question-enter-active {
  transition:
    opacity 240ms var(--ease-out),
    transform 240ms var(--ease-out);
}

.question-leave-active {
  position: absolute;
  inset-inline: 0;
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.question-enter-from {
  opacity: 0;
  transform: translateY(-0.5rem);
}

.question-leave-to {
  opacity: 0;
}

.question-move {
  transition: transform 240ms var(--ease-out);
}

.responder-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem 2rem;
  padding-top: 0.5rem;
}

.responder-messages {
  display: grid;
  gap: 0.25rem;
}

.responder-progress {
  color: var(--subtext);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
}

.responder-alert {
  color: var(--red);
  font-size: 0.875rem;
  font-weight: 500;
}

@media (max-width: 40rem) {
  .responder {
    --rail-gutter: 1.75rem;
    --rail-x: 0.3rem;
    --question-gap: 3rem;
  }

  .responder-header {
    margin-bottom: 3rem;
  }

  .responder-footer .button-primary {
    width: 100%;
  }
}
</style>
