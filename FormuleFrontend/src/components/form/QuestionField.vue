<script setup lang="ts">
import { computed, useId } from 'vue';
import type { AnswerError, AnswerValue, OptionId, Question } from '@/domain';
import { errorMessage } from '@/forms/errorMessages';
import { questionHint } from '@/forms/questionHints';
import DateAnswer from './answers/DateAnswer.vue';
import MultipleChoiceAnswer from './answers/MultipleChoiceAnswer.vue';
import ScaleAnswer from './answers/ScaleAnswer.vue';
import SingleChoiceAnswer from './answers/SingleChoiceAnswer.vue';
import TextAnswer from './answers/TextAnswer.vue';

const { question, errors = [] } = defineProps<{
  question: Question;
  /** Errores que corresponde mostrar (ya filtrados según la interacción del usuario). */
  errors?: AnswerError[];
}>();
const model = defineModel<AnswerValue>();
const emit = defineEmits<{ leave: [] }>();

const uid = useId();
const inputId = `${uid}-input`;
const descriptionId = `${uid}-description`;
const hintId = `${uid}-hint`;
const errorId = `${uid}-error`;

/** Las preguntas de opciones y escala son grupos de controles: se agrupan con fieldset/legend. */
const isGroup = computed(() => question.type !== 'text' && question.type !== 'date');
const hint = computed(() => questionHint(question));
const firstError = computed(() => errors[0]);
const message = computed(() => firstError.value && errorMessage(firstError.value, question));
const invalid = computed(() => firstError.value !== undefined);

const describedBy = computed(
  () =>
    [
      question.description && descriptionId,
      hint.value && hintId,
      // El mensaje de error siempre existe en el DOM (región viva), pero solo se enlaza si hay error.
      invalid.value && errorId,
    ]
      .filter(Boolean)
      .join(' ') || undefined,
);

// Vistas tipadas del valor para cada control. Los controles solo producen valores de su tipo.
const textValue = computed({
  get: () => (typeof model.value === 'string' ? model.value : undefined),
  set: (value: string | undefined) => (model.value = value),
});
const numberValue = computed({
  get: () => (typeof model.value === 'number' ? model.value : undefined),
  set: (value: number | undefined) => (model.value = value),
});
const listValue = computed({
  get: () => (Array.isArray(model.value) ? model.value : undefined),
  set: (value: OptionId[] | undefined) => (model.value = value),
});
</script>

<template>
  <component
    :is="isGroup ? 'fieldset' : 'div'"
    class="question"
    :aria-describedby="isGroup ? describedBy : undefined"
    :aria-invalid="isGroup ? invalid : undefined"
    :aria-required="isGroup ? question.required : undefined"
  >
    <component
      :is="isGroup ? 'legend' : 'label'"
      :for="isGroup ? undefined : inputId"
      class="question-title"
    >
      {{ question.text }}
      <span v-if="!question.required" class="question-optional">(opcional)</span>
    </component>

    <p v-if="question.description" :id="descriptionId" class="question-description">
      {{ question.description }}
    </p>
    <p v-if="hint" :id="hintId" class="question-hint">{{ hint }}</p>

    <div class="question-body">
      <TextAnswer
        v-if="question.type === 'text'"
        v-model="textValue"
        :question="question"
        :input-id="inputId"
        :described-by="describedBy"
        :invalid="invalid"
        @leave="emit('leave')"
      />
      <SingleChoiceAnswer
        v-else-if="question.type === 'singleChoice'"
        v-model="textValue"
        :question="question"
        @leave="emit('leave')"
      />
      <MultipleChoiceAnswer
        v-else-if="question.type === 'multipleChoice'"
        v-model="listValue"
        :question="question"
        @leave="emit('leave')"
      />
      <ScaleAnswer
        v-else-if="question.type === 'scale'"
        v-model="numberValue"
        :question="question"
        @leave="emit('leave')"
      />
      <DateAnswer
        v-else
        v-model="textValue"
        :question="question"
        :input-id="inputId"
        :described-by="describedBy"
        :invalid="invalid"
        @leave="emit('leave')"
      />
    </div>

    <p :id="errorId" class="question-error" aria-live="polite">{{ message }}</p>
  </component>
</template>

<style scoped>
.question {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.question-title {
  display: block;
  padding: 0;
  font-size: 1.25rem;
  font-weight: 560;
  line-height: 1.35;
  letter-spacing: -0.005em;
  text-wrap: pretty;
}

.question-optional {
  margin-inline-start: 0.25rem;
  color: var(--subtext);
  font-size: 0.875rem;
  font-weight: 400;
  letter-spacing: 0;
  white-space: nowrap;
}

.question-description,
.question-hint {
  max-width: 36em;
  margin-top: 0.4rem;
  color: var(--subtext);
}

.question-description {
  font-size: 0.9375rem;
}

.question-hint {
  font-size: 0.875rem;
}

.question-body {
  margin-top: 1.1rem;
}

.question-error {
  margin-top: 0.6rem;
  color: var(--red);
  font-size: 0.875rem;
  font-weight: 500;
}

.question-error:empty {
  /* Se mantiene en el DOM para que la región viva anuncie el error cuando aparezca. */
  margin-top: 0;
}
</style>
