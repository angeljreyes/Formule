<script setup lang="ts">
import { computed } from 'vue';
import type { TextQuestion } from '@/domain';

const { question } = defineProps<{
  question: TextQuestion;
  inputId: string;
  describedBy?: string;
  invalid: boolean;
}>();
const model = defineModel<string>();
const emit = defineEmits<{ leave: [] }>();

/** El contador aparece al acercarse al límite, para no distraer mientras hay espacio de sobra. */
const COUNTER_THRESHOLD = 0.8;

const length = computed(() => model.value?.length ?? 0);
const showCounter = computed(
  () => question.maxLength !== undefined && length.value >= question.maxLength * COUNTER_THRESHOLD,
);

function onInput(event: Event) {
  const { value } = event.target as HTMLInputElement | HTMLTextAreaElement;
  model.value = value === '' ? undefined : value;
}
</script>

<template>
  <div class="text-answer">
    <textarea
      v-if="question.multiline"
      :id="inputId"
      class="field text-answer-multiline"
      rows="4"
      :value="model ?? ''"
      :maxlength="question.maxLength"
      :aria-required="question.required"
      :aria-invalid="invalid"
      :aria-describedby="describedBy"
      @input="onInput"
      @blur="emit('leave')"
    ></textarea>
    <input
      v-else
      :id="inputId"
      class="field"
      type="text"
      :value="model ?? ''"
      :maxlength="question.maxLength"
      :aria-required="question.required"
      :aria-invalid="invalid"
      :aria-describedby="describedBy"
      @input="onInput"
      @blur="emit('leave')"
    />
    <p v-if="showCounter" class="text-answer-counter">
      {{ length }} / {{ question.maxLength }}
      <span class="visually-hidden">caracteres</span>
    </p>
  </div>
</template>

<style scoped>
.text-answer-multiline {
  min-height: 7.5rem;
  resize: vertical;
  field-sizing: content;
}

.text-answer-counter {
  margin-top: 0.4rem;
  color: var(--subtext);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  text-align: end;
}
</style>
