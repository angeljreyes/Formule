<script setup lang="ts">
import type { ScaleQuestion } from '@/domain';
import NumberField from './NumberField.vue';

const { question } = defineProps<{ question: ScaleQuestion; invalid: boolean }>();
const emit = defineEmits<{ update: [question: ScaleQuestion] }>();

function update(changes: Partial<ScaleQuestion>) {
  emit('update', { ...question, ...changes });
}

const labelValue = (event: Event) => (event.target as HTMLInputElement).value || undefined;
</script>

<template>
  <div class="scale-settings">
    <div class="scale-row">
      <NumberField
        label="Desde"
        :model-value="question.min"
        :invalid="invalid"
        @update:model-value="update({ min: $event })"
      />
      <NumberField
        label="hasta"
        :model-value="question.max"
        :invalid="invalid"
        @update:model-value="update({ max: $event })"
      />
      <NumberField
        label="en saltos de"
        :model-value="question.step"
        :invalid="invalid"
        @update:model-value="update({ step: $event })"
      />
    </div>
    <div class="scale-row">
      <input
        class="field field--compact scale-label"
        type="text"
        :value="question.minLabel"
        :placeholder="`Texto para ${question.min}`"
        :aria-label="`Texto para ${question.min}`"
        @input="update({ minLabel: labelValue($event) })"
      />
      <input
        class="field field--compact scale-label"
        type="text"
        :value="question.maxLabel"
        :placeholder="`Texto para ${question.max}`"
        :aria-label="`Texto para ${question.max}`"
        @input="update({ maxLabel: labelValue($event) })"
      />
    </div>
  </div>
</template>

<style scoped>
.scale-settings {
  display: grid;
  gap: 0.6rem;
}

.scale-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}

.scale-label {
  flex: 1 1 10rem;
  width: auto;
  min-width: 0;
}
</style>
