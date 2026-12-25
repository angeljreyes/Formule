<script setup lang="ts">
import { computed, shallowRef, useId } from 'vue';
import type { ChoiceQuestion, DefinitionError, OptionId, Question } from '@/domain';
import { definitionErrorMessage } from '@/forms/definitionErrorMessages';
import AutoTextarea from './AutoTextarea.vue';
import ChoiceOptionsEditor from './ChoiceOptionsEditor.vue';
import EditorIcon from './EditorIcon.vue';
import QuestionSettings from './QuestionSettings.vue';
import ScaleSettings from './ScaleSettings.vue';

const { question, errors } = defineProps<{
  question: Question;
  /** Todas las preguntas del formulario, en orden. */
  questions: Question[];
  /** Errores de esta pregunta que corresponde mostrar. */
  errors: DefinitionError[];
  locked: boolean;
}>();
const emit = defineEmits<{
  update: [question: Question];
  convert: [type: ChoiceQuestion['type']];
  remove: [];
  addOption: [index: number];
  removeOption: [optionId: OptionId];
}>();

const settingsId = useId();
const settingsOpen = shallowRef(false);

const conversion = computed(() => {
  if (question.type === 'singleChoice') {
    return { type: 'multipleChoice', label: 'Cambiar a selección múltiple' } as const;
  }
  if (question.type === 'multipleChoice') {
    return { type: 'singleChoice', label: 'Cambiar a selección única' } as const;
  }
  return undefined;
});

const hasError = (prefix: string) => errors.some(({ code }) => code.startsWith(prefix));
const invalidOptionIds = computed(
  () => new Set(errors.flatMap(({ optionId }) => (optionId === undefined ? [] : [optionId]))),
);
/** Sin repetir. Con el panel abierto, los errores de la regla se muestran en cada condición. */
const messages = computed(() => {
  const shown = errors.filter(({ code }) => !(settingsOpen.value && code.startsWith('rule')));
  return [...new Set(shown.map(definitionErrorMessage))];
});
</script>

<template>
  <div class="question-editor">
    <fieldset class="question-fields" :disabled="locked">
      <AutoTextarea
        class="question-text"
        placeholder="Escribe la pregunta"
        data-question-text
        :aria-label="`Pregunta ${question.order}`"
        :aria-invalid="hasError('emptyQuestionText')"
        :model-value="question.text"
        @update:model-value="emit('update', { ...question, text: $event })"
      />

      <div class="question-body">
        <ChoiceOptionsEditor
          v-if="question.type === 'singleChoice' || question.type === 'multipleChoice'"
          :question="question"
          :invalid-option-ids="invalidOptionIds"
          @update="emit('update', $event)"
          @add="emit('addOption', $event)"
          @remove="emit('removeOption', $event)"
        />
        <ScaleSettings
          v-else-if="question.type === 'scale'"
          :question="question"
          :invalid="hasError('invalidScale')"
          @update="emit('update', $event)"
        />
        <p v-else class="question-preview">
          {{
            question.type === 'date'
              ? 'Se responde con una fecha'
              : question.multiline
                ? 'Se responde con un texto de varias líneas'
                : 'Se responde con un texto'
          }}
        </p>
      </div>
    </fieldset>

    <ul v-if="messages.length > 0" class="question-errors">
      <li v-for="message in messages" :key="message">{{ message }}</li>
    </ul>

    <div class="question-footer">
      <label class="question-optional">
        <input
          class="choice-control"
          type="checkbox"
          :disabled="locked"
          :checked="!question.required"
          @change="emit('update', { ...question, required: !question.required })"
        />
        <span>Opcional</span>
      </label>

      <div v-if="!locked" class="question-actions">
        <button
          v-if="conversion"
          type="button"
          class="button-quiet"
          @click="emit('convert', conversion.type)"
        >
          <EditorIcon name="swap" />
          {{ conversion.label }}
        </button>
        <button
          type="button"
          class="button-quiet button-quiet--icon button-quiet--danger"
          :aria-label="`Eliminar pregunta ${question.order}`"
          title="Eliminar pregunta"
          @click="emit('remove')"
        >
          <EditorIcon name="trash" />
        </button>
      </div>

      <div class="question-settings-toggle">
        <span v-if="question.visibility" class="question-conditional">Condicional</span>
        <button
          type="button"
          class="button-quiet button-quiet--icon"
          :aria-label="`Opciones de la pregunta ${question.order}`"
          title="Visibilidad y más opciones"
          :aria-expanded="settingsOpen"
          :aria-controls="settingsOpen ? settingsId : undefined"
          @click="settingsOpen = !settingsOpen"
        >
          <EditorIcon name="chevron" class="question-chevron" />
        </button>
      </div>
    </div>

    <fieldset v-if="settingsOpen" :id="settingsId" class="question-fields" :disabled="locked">
      <QuestionSettings
        :question="question"
        :questions="questions"
        @update="emit('update', $event)"
      />
    </fieldset>
  </div>
</template>

<style scoped>
.question-fields {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.question-text {
  font-size: 1.25rem;
  font-weight: 560;
  line-height: 1.35;
  letter-spacing: -0.005em;
}

.question-body {
  margin-top: 0.6rem;
  /* Alinea el contenido con el texto de los campos, que tienen relleno propio. */
  padding-inline-start: 0.5rem;
}

.question-preview {
  color: var(--subtext);
  font-size: 0.9375rem;
}

.question-errors {
  display: grid;
  gap: 0.2rem;
  margin: 0.6rem 0 0;
  padding: 0 0 0 0.5rem;
  color: var(--red);
  font-size: 0.875rem;
  font-weight: 500;
  list-style: none;
}

.question-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.5rem;
  min-height: 2.25rem;
  margin-top: 0.6rem;
  padding-inline-start: 0.5rem;
}

.question-optional {
  display: flex;
  gap: 0.6rem;
  margin-inline-end: auto;
  font-size: 0.9375rem;
  cursor: pointer;
}

.question-optional:has(:disabled) {
  color: var(--subtext);
  cursor: default;
}

.question-actions,
.question-settings-toggle {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.question-conditional {
  color: var(--mauve);
  font-size: 0.875rem;
  font-weight: 500;
}

.question-chevron {
  transition: transform 180ms var(--ease-out);
}

[aria-expanded='true'] > .question-chevron {
  transform: rotate(180deg);
}

/* En pantallas angostas, dos acciones no caben junto a la casilla: bajan a su propia fila. */
@media (max-width: 40rem) {
  .question-actions:has(> :nth-child(2)) {
    order: 1;
    flex-basis: 100%;
    justify-content: space-between;
    margin-inline-start: -0.65rem;
  }
}

/* Con ratón, las acciones aparecen al apuntar a la pregunta o al llegar a ellas con el teclado. */
@media (hover: hover) and (pointer: fine) {
  .question-actions {
    opacity: 0;
    transition: opacity 120ms ease;
  }

  .question-editor:hover .question-actions,
  .question-actions:has(:focus-visible) {
    opacity: 1;
  }
}
</style>
