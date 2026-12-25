<script setup lang="ts">
import { computed, useAttrs } from 'vue';

/**
 * Campo de texto que crece con su contenido. `class` se aplica al contenedor, del que el campo hereda
 * la tipografía; los demás atributos, al `<textarea>`.
 */
defineOptions({ inheritAttrs: false });

const { multiline = false } = defineProps<{
  /** Permite saltos de línea. Sin esto, Enter no hace nada y los saltos pegados se unen. */
  multiline?: boolean;
}>();
const model = defineModel<string>({ required: true });

const attrs = useAttrs();
const fieldAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'class')),
);

function onInput(event: Event) {
  const field = event.target as HTMLTextAreaElement;
  if (!multiline && field.value.includes('\n')) {
    field.value = field.value.replace(/\s*\n\s*/g, ' ');
  }
  model.value = field.value;
}

function onEnter(event: KeyboardEvent) {
  if (!multiline && !event.isComposing) event.preventDefault();
}
</script>

<template>
  <!-- El pseudoelemento copia el texto y da su alto al campo, que ocupa la misma celda. -->
  <div class="auto-textarea" :class="$attrs.class" :data-value="model">
    <textarea
      class="field-inline auto-textarea-field"
      rows="1"
      v-bind="fieldAttrs"
      :value="model"
      @input="onInput"
      @keydown.enter="onEnter"
    ></textarea>
  </div>
</template>

<style scoped>
.auto-textarea {
  display: grid;
  min-width: 0;
}

.auto-textarea::after,
.auto-textarea-field {
  grid-area: 1 / 1;
  min-width: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.auto-textarea::after {
  /* El espacio final reserva el alto de una última línea vacía. */
  content: attr(data-value) ' ';
  padding: 0.2rem 0.5rem;
  visibility: hidden;
}

.auto-textarea-field {
  overflow: hidden;
  resize: none;
}
</style>
