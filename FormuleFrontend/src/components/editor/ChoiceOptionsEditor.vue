<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue';
import type { ChoiceOption, ChoiceQuestion, OptionId } from '@/domain';
import EditorIcon from './EditorIcon.vue';

const { question, invalidOptionIds } = defineProps<{
  question: ChoiceQuestion;
  invalidOptionIds: ReadonlySet<OptionId>;
}>();
const emit = defineEmits<{
  update: [question: ChoiceQuestion];
  /** Agrega una opción vacía en la posición `index`. */
  add: [index: number];
  remove: [optionId: OptionId];
}>();

const list = useTemplateRef<HTMLElement>('list');
const options = computed(() => [...question.options].sort((a, b) => a.order - b.order));

function rename(option: ChoiceOption, event: Event) {
  const text = (event.target as HTMLInputElement).value;
  emit('update', {
    ...question,
    options: options.value.map((current) =>
      current.id === option.id ? { ...current, text } : current,
    ),
  });
}

async function focusOption(index: number) {
  await nextTick();
  list.value?.querySelectorAll('input')[index]?.focus();
}

function add(index: number) {
  emit('add', index);
  void focusOption(index);
}

function onEnter(event: KeyboardEvent, index: number) {
  if (!event.isComposing) add(index + 1);
}

function remove(option: ChoiceOption, index: number) {
  emit('remove', option.id);
  void focusOption(Math.min(index, options.value.length - 2));
}

/** Retroceso en una opción vacía la elimina y sigue en la anterior. */
function onBackspace(event: KeyboardEvent, option: ChoiceOption, index: number) {
  if (option.text !== '' || options.value.length === 1) return;
  event.preventDefault();
  emit('remove', option.id);
  void focusOption(Math.max(index - 1, 0));
}
</script>

<template>
  <div>
    <ul ref="list" class="options">
      <li v-for="(option, index) in options" :key="option.id" class="option">
        <span class="option-marker" :class="`option-marker--${question.type}`"></span>
        <input
          class="field-inline"
          type="text"
          :value="option.text"
          :placeholder="`Opción ${index + 1}`"
          :aria-label="`Opción ${index + 1}`"
          :aria-invalid="invalidOptionIds.has(option.id)"
          :data-option-id="option.id"
          @input="rename(option, $event)"
          @keydown.enter.prevent="onEnter($event, index)"
          @keydown.backspace="onBackspace($event, option, index)"
        />
        <button
          type="button"
          class="button-quiet button-quiet--icon"
          :aria-label="`Eliminar opción ${index + 1}`"
          title="Eliminar opción"
          @click="remove(option, index)"
        >
          <EditorIcon name="close" />
        </button>
      </li>
    </ul>
    <button type="button" class="button-quiet options-add" @click="add(options.length)">
      <EditorIcon name="plus" />
      Agregar opción
    </button>
  </div>
</template>

<style scoped>
.options {
  display: grid;
  gap: 0.125rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.option {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.option-marker {
  flex: none;
  width: 1.05rem;
  height: 1.05rem;
  border: 1.5px solid var(--overlay);
}

.option-marker--singleChoice {
  border-radius: 50%;
}

.option-marker--multipleChoice {
  border-radius: 0.3rem;
}

.options-add {
  /* Alinea el icono con los marcadores de las opciones. */
  margin-inline-start: -0.65rem;
}
</style>
