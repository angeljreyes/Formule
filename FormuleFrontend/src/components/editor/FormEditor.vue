<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import type { SaveStatus } from '@/composables/useAutosave';
import { useFormEditor } from '@/composables/useFormEditor';
import { useSortableList } from '@/composables/useSortableList';
import {
  dependentQuestions,
  type DefinitionError,
  type Form,
  type Question,
  type QuestionId,
  type QuestionType,
} from '@/domain';
import { definitionErrorMessage } from '@/forms/definitionErrorMessages';
import { numberedLabel } from '@/forms/questionLabels';
import AddQuestionMenu from './AddQuestionMenu.vue';
import AutoTextarea from './AutoTextarea.vue';
import ConfirmDialog from './ConfirmDialog.vue';
import EditorIcon from './EditorIcon.vue';
import QuestionEditor from './QuestionEditor.vue';

const { initialForm } = defineProps<{
  /** Formulario con el que empieza la edición. Los cambios posteriores se emiten con `change`. */
  initialForm: Form;
  saveStatus: SaveStatus;
}>();
const emit = defineEmits<{
  change: [form: Form];
  retrySave: [];
}>();

const SAVE_LABELS: Record<SaveStatus, string> = {
  saved: 'Guardado',
  saving: 'Guardando…',
  failed: 'No se pudo guardar',
};

const editor = useFormEditor(initialForm);
const { form, locked, shownErrors } = editor;
watch(form, (current) => emit('change', current));

const root = useTemplateRef<HTMLElement>('root');
const list = useTemplateRef<HTMLElement>('list');
const announcement = shallowRef('');

const questions = computed(() => [...form.value.questions].sort((a, b) => a.order - b.order));
const formErrors = computed(() => shownErrors.value.filter((error) => !error.questionId));
const errorsByQuestion = computed(() => {
  const byQuestion = new Map<QuestionId, DefinitionError[]>();
  for (const error of shownErrors.value) {
    if (error.questionId === undefined) continue;
    byQuestion.set(error.questionId, [...(byQuestion.get(error.questionId) ?? []), error]);
  }
  return byQuestion;
});

/* Foco: tras cada cambio, quien usa teclado o lector de pantalla sigue donde ocurrió. */

async function focusIn(selector: string) {
  await nextTick();
  const target = root.value?.querySelector<HTMLElement>(selector);
  target?.focus({ preventScroll: true });
  target?.scrollIntoView?.({ block: 'nearest' });
}

const itemSelector = (id: QuestionId) => `[data-question-id="${CSS.escape(id)}"]`;

function focusError({ code, questionId, optionId }: DefinitionError) {
  if (code === 'emptyTitle') return focusIn('[data-form-title]');
  if (questionId === undefined) return focusIn('[data-add-question] button');
  const field =
    optionId === undefined ? '[data-question-text]' : `[data-option-id="${CSS.escape(optionId)}"]`;
  return focusIn(`${itemSelector(questionId)} ${field}`);
}

/* Agregar y eliminar */

function addQuestion(type: QuestionType, index?: number) {
  const id = editor.addQuestion(type, index);
  if (id !== undefined) void focusIn(`${itemSelector(id)} [data-question-text]`);
}

const removing = shallowRef<Question>();
const affected = computed(() =>
  removing.value ? dependentQuestions(form.value, removing.value.id) : [],
);

function confirmRemoval() {
  const question = removing.value;
  if (!question) return;
  removing.value = undefined;
  editor.removeQuestion(question.id);
  announcement.value = `Pregunta ${question.order} eliminada`;
  const next = questions.value[Math.min(question.order, questions.value.length) - 1];
  void focusIn(
    next ? `${itemSelector(next.id)} [data-question-text]` : '[data-add-question] button',
  );
}

/* Reordenar */

const sortable = useSortableList({
  items: () => [...(list.value?.children ?? [])] as HTMLElement[],
  onMove: moveQuestion,
});

function moveQuestion(from: number, to: number) {
  const question = questions.value[from];
  if (!question || to < 0 || to >= questions.value.length) return;
  editor.moveQuestion(question.id, to);
  announcement.value = `Pregunta movida a la posición ${to + 1} de ${questions.value.length}`;
  void focusIn(`${itemSelector(question.id)} [data-handle]`);
}

function itemStyle(index: number) {
  const offset = sortable.offsetOf(index);
  return offset === 0 ? undefined : { transform: `translateY(${offset}px)` };
}

/* Publicar */

function publish() {
  const result = editor.publish();
  const [first] = result.ok ? [] : result.errors;
  if (first) void focusError(first);
}
</script>

<template>
  <div ref="root" class="editor">
    <p class="visually-hidden" aria-live="polite">{{ announcement }}</p>

    <div class="editor-bar">
      <RouterLink class="button-quiet editor-back" :to="{ name: 'form-list' }">
        Formularios
      </RouterLink>
      <p class="editor-save" :class="`editor-save--${saveStatus}`" role="status">
        {{ SAVE_LABELS[saveStatus] }}
      </p>
      <button
        v-if="saveStatus === 'failed'"
        type="button"
        class="link-button"
        @click="emit('retrySave')"
      >
        Reintentar
      </button>
      <button v-if="!locked" type="button" class="button-primary editor-publish" @click="publish">
        Publicar
      </button>
    </div>

    <section v-if="locked" class="editor-locked">
      <p>Este formulario está publicado y acepta respuestas. Vuelve a borrador para editarlo.</p>
      <div class="editor-locked-actions">
        <RouterLink class="button-quiet" :to="{ name: 'form', params: { id: form.id } }">
          Ver formulario
        </RouterLink>
        <button type="button" class="button-quiet" @click="editor.unpublish()">
          Volver a borrador
        </button>
      </div>
    </section>

    <header class="editor-header">
      <fieldset class="editor-details" :disabled="locked">
        <AutoTextarea
          class="editor-title"
          placeholder="Formulario sin título"
          aria-label="Título del formulario"
          data-form-title
          :aria-invalid="formErrors.some(({ code }) => code === 'emptyTitle')"
          :model-value="form.title"
          @update:model-value="editor.setTitle($event)"
        />
        <AutoTextarea
          v-if="!locked || form.description"
          class="editor-description"
          multiline
          placeholder="Agrega una descripción"
          aria-label="Descripción del formulario"
          :model-value="form.description ?? ''"
          @update:model-value="editor.setDescription($event)"
        />
      </fieldset>
      <ul v-if="formErrors.length > 0" class="editor-errors">
        <li v-for="error in formErrors" :key="error.code">{{ definitionErrorMessage(error) }}</li>
      </ul>
    </header>

    <ol ref="list" class="editor-list" :class="{ 'editor-list--sorting': sortable.drag.value }">
      <li
        v-for="(question, index) in questions"
        :key="question.id"
        class="editor-item"
        :class="{ 'editor-item--dragged': sortable.drag.value?.from === index }"
        :style="itemStyle(index)"
        :data-question-id="question.id"
      >
        <button
          type="button"
          class="editor-handle"
          data-handle
          :disabled="locked"
          :aria-label="`Mover pregunta ${question.order}`"
          title="Arrastra para reordenar, o usa las flechas arriba y abajo"
          @pointerdown="sortable.start($event, index)"
          @keydown.up.prevent="moveQuestion(index, index - 1)"
          @keydown.down.prevent="moveQuestion(index, index + 1)"
        >
          <span class="editor-handle-number">{{ question.order }}</span>
          <EditorIcon class="editor-handle-grip" name="grip" />
        </button>

        <QuestionEditor
          :question="question"
          :questions="questions"
          :errors="errorsByQuestion.get(question.id) ?? []"
          :locked="locked"
          @update="editor.updateQuestion($event)"
          @convert="editor.convertChoiceQuestion(question.id, $event)"
          @remove="removing = question"
          @add-option="editor.addOption(question.id, $event)"
          @remove-option="editor.removeOption(question.id, $event)"
        />

        <div v-if="!locked && index < questions.length - 1" class="editor-insert">
          <AddQuestionMenu
            compact
            :label="`Insertar pregunta entre la ${question.order} y la ${question.order + 1}`"
            @select="addQuestion($event, index + 1)"
          />
        </div>
      </li>
    </ol>

    <div v-if="!locked" class="editor-add" data-add-question>
      <AddQuestionMenu label="Agregar pregunta" @select="addQuestion($event)" />
    </div>

    <ConfirmDialog
      v-if="removing"
      :title="`¿Eliminar la pregunta ${removing.order}?`"
      confirm-label="Eliminar"
      @confirm="confirmRemoval"
      @cancel="removing = undefined"
    >
      <p>Se eliminará «{{ numberedLabel(removing) }}». No se puede deshacer.</p>
      <template v-if="affected.length > 0">
        <p>También se quitarán las condiciones que dependen de ella en:</p>
        <ul class="editor-affected">
          <li v-for="question in affected" :key="question.id">{{ numberedLabel(question) }}</li>
        </ul>
      </template>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.editor {
  /* El riel lleva los números de pregunta, que también son las asas para reordenar. */
  --rail-gutter: 2.75rem;
  --handle-size: 1.85rem;
  --question-gap: 3.75rem;

  padding-inline-start: var(--rail-gutter);
}

.editor-bar {
  position: sticky;
  z-index: 5;
  top: 0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: -1.5rem 0 1.75rem calc(-1 * var(--rail-gutter));
  padding-block: 0.6rem;
  background: var(--base);
}

/* Al enfocar un control, la página no debe dejarlo debajo de la barra fija. */
:global(html:has(.editor-bar)) {
  scroll-padding-block: 5rem 2rem;
}

.editor-back {
  margin-inline: -0.65rem auto;
}

.editor-save {
  color: var(--subtext);
  font-size: 0.875rem;
}

.editor-save--failed {
  color: var(--red);
  font-weight: 500;
}

.editor-publish {
  padding: 0.5rem 1.15rem;
}

.editor-locked {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 2rem;
  padding: 0.9rem 1.1rem;
  border-radius: var(--radius);
  background: var(--mauve-tint);
  font-size: 0.9375rem;
}

.editor-locked-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-inline-start: -0.65rem;
}

.editor-locked-actions .button-quiet {
  color: var(--text);
  font-weight: 560;
}

.editor-header {
  margin-bottom: 3.25rem;
}

.editor-details {
  display: grid;
  gap: 0.6rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.editor-title {
  font-size: clamp(2rem, 1.35rem + 2.3vw, 2.75rem);
  font-weight: 650;
  line-height: 1.12;
  letter-spacing: -0.022em;
}

.editor-description {
  color: var(--subtext);
  font-size: 1.0625rem;
  line-height: 1.65;
}

.editor-errors {
  margin: 0.75rem 0 0;
  padding: 0 0 0 0.5rem;
  color: var(--red);
  font-size: 0.875rem;
  font-weight: 500;
  list-style: none;
}

.editor-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.editor-item {
  position: relative;
  padding-bottom: var(--question-gap);
}

/* Tramo del riel hasta la pregunta siguiente. */
.editor-item::before {
  content: '';
  position: absolute;
  top: calc(var(--handle-size) + 0.4rem);
  bottom: 0.2rem;
  left: calc(var(--handle-size) / 2 - var(--rail-gutter) - 0.75px);
  width: 1.5px;
  border-radius: 1px;
  background: var(--rail);
}

.editor-handle {
  position: absolute;
  top: 0.1rem;
  left: calc(-1 * var(--rail-gutter));
  display: grid;
  place-items: center;
  width: var(--handle-size);
  height: var(--handle-size);
  padding: 0;
  border: 1.5px solid var(--overlay);
  border-radius: 50%;
  background: var(--base);
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

/* Área táctil más amplia que el círculo visible. */
.editor-handle::after {
  content: '';
  position: absolute;
  inset: -0.5rem;
}

.editor-handle > * {
  grid-area: 1 / 1;
}

.editor-handle:disabled {
  border-color: var(--surface1);
  color: var(--subtext);
  cursor: default;
}

.editor-handle-grip {
  opacity: 0;
}

.editor-handle:hover:not(:disabled),
.editor-handle:focus-visible,
.editor-item--dragged .editor-handle {
  border-color: var(--mauve);
  color: var(--mauve);
}

.editor-handle:hover:not(:disabled) .editor-handle-grip,
.editor-item--dragged .editor-handle-grip {
  opacity: 1;
}

.editor-handle:hover:not(:disabled) .editor-handle-number,
.editor-item--dragged .editor-handle-number {
  opacity: 0;
}

.editor-list--sorting {
  cursor: grabbing;
  user-select: none;
  -webkit-user-select: none;
}

.editor-list--sorting .editor-item:not(.editor-item--dragged) {
  transition: transform 180ms var(--ease-out);
}

.editor-item--dragged {
  z-index: 4;
}

/* La pregunta en movimiento se levanta como una hoja opaca, con su número incluido. */
.editor-item--dragged::before {
  z-index: -1;
  inset: -0.75rem -0.75rem calc(var(--question-gap) - 1rem) calc(-1 * var(--rail-gutter) - 0.6rem);
  width: auto;
  border: 1px solid var(--surface0);
  border-radius: var(--radius);
  background: var(--base);
  box-shadow: 0 0.6rem 1.8rem rgb(0 0 0 / 16%);
}

.editor-item--dragged .editor-handle {
  cursor: grabbing;
}

.editor-list--sorting .editor-insert {
  visibility: hidden;
}

/* Franja entre dos preguntas: el botón de insertar queda sobre el riel. */
.editor-insert {
  position: absolute;
  z-index: 2;
  bottom: 0;
  left: calc(-1 * var(--rail-gutter));
  right: 0;
  display: flex;
  align-items: center;
  height: var(--question-gap);
  padding-inline-start: calc((var(--handle-size) - 1.75rem) / 2);
}

.editor-insert:has(.add-menu--open) {
  z-index: 3;
}

.editor-affected {
  margin: 0;
  padding-inline-start: 1.25rem;
}

@media (hover: hover) and (pointer: fine) {
  .editor-insert > * {
    opacity: 0;
    transition: opacity 120ms ease;
  }

  .editor-insert:hover > *,
  .editor-insert:has(:focus-visible) > *,
  .editor-insert:has(.add-menu--open) > * {
    opacity: 1;
  }
}

@media (max-width: 40rem) {
  .editor {
    --rail-gutter: 2.4rem;
  }

  .editor-bar {
    margin-top: -2.25rem;
  }
}
</style>
