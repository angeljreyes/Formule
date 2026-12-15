<script setup lang="ts">
import { computed, useId } from 'vue';
import type { OptionId, SingleChoiceQuestion } from '@/domain';

const { question } = defineProps<{ question: SingleChoiceQuestion }>();
const model = defineModel<OptionId>();
const emit = defineEmits<{ leave: [] }>();

const name = useId();
const sortedOptions = computed(() => [...question.options].sort((a, b) => a.order - b.order));

function select(optionId: OptionId) {
  model.value = optionId;
  emit('leave');
}

function clear() {
  model.value = undefined;
  emit('leave');
}
</script>

<template>
  <div class="single-choice">
    <div class="choice-list">
      <label v-for="option in sortedOptions" :key="option.id" class="choice">
        <input
          class="choice-control"
          type="radio"
          :name="name"
          :value="option.id"
          :checked="model === option.id"
          @change="select(option.id)"
        />
        <span>{{ option.text }}</span>
      </label>
    </div>
    <button
      v-if="!question.required && model !== undefined"
      type="button"
      class="link-button single-choice-clear"
      @click="clear"
    >
      Quitar selección
    </button>
  </div>
</template>

<style scoped>
.single-choice-clear {
  margin-top: 0.5rem;
}
</style>
