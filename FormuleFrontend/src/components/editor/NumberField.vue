<script setup lang="ts">
import { computed, shallowRef } from 'vue';

/**
 * Campo numérico que solo entrega números finitos. Vaciarlo entrega `undefined` si es opcional; si
 * no, al salir vuelve a mostrar el último valor válido.
 */
const { optional = false } = defineProps<{
  label: string;
  /** Oculta la etiqueta a la vista cuando el contexto ya la explica. */
  hideLabel?: boolean;
  optional?: boolean;
  invalid?: boolean;
}>();
const model = defineModel<number>();

/** Texto mientras se escribe: puede no ser todavía un número válido. */
const draft = shallowRef<string>();
const shown = computed(() => draft.value ?? String(model.value ?? ''));

function onInput(event: Event) {
  const { value } = event.target as HTMLInputElement;
  draft.value = value;
  if (value.trim() === '') {
    if (optional) model.value = undefined;
  } else if (Number.isFinite(Number(value))) {
    model.value = Number(value);
  }
}
</script>

<template>
  <label class="number-field">
    <span :class="{ 'visually-hidden': hideLabel }">{{ label }}</span>
    <input
      class="field field--compact number-field-input"
      type="number"
      step="any"
      :value="shown"
      :aria-invalid="invalid"
      @input="onInput"
      @blur="draft = undefined"
    />
  </label>
</template>

<style scoped>
.number-field {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.number-field-input {
  width: 6rem;
  font-variant-numeric: tabular-nums;
}
</style>
