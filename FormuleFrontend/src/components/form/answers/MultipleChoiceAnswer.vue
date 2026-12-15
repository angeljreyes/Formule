<script setup lang="ts">
import { computed } from 'vue';
import type { MultipleChoiceQuestion, OptionId } from '@/domain';

const { question } = defineProps<{ question: MultipleChoiceQuestion }>();
const model = defineModel<OptionId[]>();
const emit = defineEmits<{ leave: [] }>();

const sortedOptions = computed(() => [...question.options].sort((a, b) => a.order - b.order));
const selected = computed(() => new Set(model.value ?? []));
/** Al llegar al máximo se bloquean las opciones no marcadas: no se puede elegir de más. */
const atMax = computed(
  () => question.maxSelections !== undefined && selected.value.size >= question.maxSelections,
);

function toggle(optionId: OptionId, checked: boolean) {
  const next = new Set(selected.value);
  if (checked) next.add(optionId);
  else next.delete(optionId);
  // Conserva el orden de las opciones y nunca repite una opción.
  const value = sortedOptions.value.map((option) => option.id).filter((id) => next.has(id));
  model.value = value.length > 0 ? value : undefined;
  emit('leave');
}
</script>

<template>
  <div class="choice-list">
    <label v-for="option in sortedOptions" :key="option.id" class="choice">
      <input
        class="choice-control"
        type="checkbox"
        :value="option.id"
        :checked="selected.has(option.id)"
        :disabled="atMax && !selected.has(option.id)"
        @change="toggle(option.id, ($event.target as HTMLInputElement).checked)"
      />
      <span>{{ option.text }}</span>
    </label>
  </div>
</template>
