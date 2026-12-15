<script setup lang="ts">
import type { DateQuestion, IsoDate } from '@/domain';

defineProps<{
  question: DateQuestion;
  inputId: string;
  describedBy?: string;
  invalid: boolean;
}>();
const model = defineModel<IsoDate>();
const emit = defineEmits<{ leave: [] }>();

function onInput(event: Event) {
  // El input nativo entrega '' mientras la fecha está incompleta: cuenta como sin respuesta.
  const { value } = event.target as HTMLInputElement;
  model.value = value === '' ? undefined : value;
}
</script>

<template>
  <input
    :id="inputId"
    class="field date-answer"
    type="date"
    :value="model ?? ''"
    :min="question.minDate"
    :max="question.maxDate"
    :aria-required="question.required"
    :aria-invalid="invalid"
    :aria-describedby="describedBy"
    @input="onInput"
    @blur="emit('leave')"
  />
</template>

<style scoped>
.date-answer {
  width: auto;
  min-width: 12rem;
  font-variant-numeric: tabular-nums;
}
</style>
