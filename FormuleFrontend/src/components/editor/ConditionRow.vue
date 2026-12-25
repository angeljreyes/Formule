<script setup lang="ts">
import { computed } from 'vue';
import {
  OPERATORS_BY_TYPE,
  changeOperator,
  createComparison,
  operatorArity,
  supportsOperator,
  type Comparison,
  type ComparisonValue,
  type DefinitionErrorCode,
  type Operator,
  type OptionId,
  type Question,
} from '@/domain';
import { definitionErrorMessage } from '@/forms/definitionErrorMessages';
import { operatorLabel } from '@/forms/operatorLabels';
import { numberedLabel } from '@/forms/questionLabels';
import EditorIcon from './EditorIcon.vue';
import NumberField from './NumberField.vue';

const { comparison, number, sources, source } = defineProps<{
  comparison: Comparison;
  /** Número de la condición dentro de la regla, desde 1. */
  number: number;
  /** Preguntas anteriores, las únicas de las que se puede depender. */
  sources: Question[];
  /** Pregunta de origen actual. Puede no estar en `sources` si la regla quedó rota. */
  source?: Question;
  error?: DefinitionErrorCode;
}>();
const emit = defineEmits<{ update: [comparison: Comparison]; remove: [] }>();

const suffix = computed(() => `de la condición ${number}`);
const sourceIsPrevious = computed(() => sources.some(({ id }) => id === comparison.questionId));
const operatorSupported = computed(
  () => source !== undefined && supportsOperator(source.type, comparison.operator),
);
const arity = computed(() => operatorArity(comparison.operator));
const options = computed(() =>
  source && 'options' in source ? [...source.options].sort((a, b) => a.order - b.order) : [],
);
const selectedIds = computed<readonly OptionId[]>(() =>
  Array.isArray(comparison.value) ? comparison.value : [],
);

const valueOf = (event: Event) => (event.target as HTMLInputElement | HTMLSelectElement).value;

function setSource(event: Event) {
  const next = sources.find(({ id }) => id === valueOf(event));
  if (next) emit('update', createComparison(next));
}

function setOperator(event: Event) {
  emit('update', changeOperator(comparison, valueOf(event) as Operator));
}

function setValue(value: ComparisonValue | undefined) {
  const { kind, questionId, operator } = comparison;
  const empty = value === undefined || value === '' || (Array.isArray(value) && !value.length);
  emit('update', { kind, questionId, operator, ...(empty ? {} : { value }) });
}

function toggleOption(optionId: OptionId) {
  // Se conserva el orden de las opciones, no el orden en que se marcaron.
  setValue(
    options.value
      .map(({ id }) => id)
      .filter((id) => (id === optionId) !== selectedIds.value.includes(id)),
  );
}
</script>

<template>
  <li class="condition">
    <div class="condition-fields">
      <select
        class="field field--compact condition-source"
        :aria-label="`Pregunta ${suffix}`"
        :value="comparison.questionId"
        @change="setSource"
      >
        <option v-if="!sourceIsPrevious" :value="comparison.questionId" disabled>
          {{ source ? numberedLabel(source) : 'Pregunta eliminada' }}
        </option>
        <option v-for="item in sources" :key="item.id" :value="item.id">
          {{ numberedLabel(item) }}
        </option>
      </select>

      <select
        v-if="source"
        class="field field--compact condition-operator"
        :aria-label="`Comparación ${suffix}`"
        :value="comparison.operator"
        @change="setOperator"
      >
        <option v-if="!operatorSupported" :value="comparison.operator" disabled>
          {{ operatorLabel(source.type, comparison.operator) }}
        </option>
        <option v-for="item in OPERATORS_BY_TYPE[source.type]" :key="item" :value="item">
          {{ operatorLabel(source.type, item) }}
        </option>
      </select>

      <template v-if="source && operatorSupported && arity === 'single'">
        <select
          v-if="options.length > 0"
          class="field field--compact condition-value"
          :aria-label="`Valor ${suffix}`"
          :value="comparison.value ?? ''"
          @change="setValue(valueOf($event))"
        >
          <option value="" disabled>Elige una opción</option>
          <option v-for="option in options" :key="option.id" :value="option.id">
            {{ numberedLabel(option) }}
          </option>
        </select>
        <NumberField
          v-else-if="source.type === 'scale'"
          :label="`Valor ${suffix}`"
          hide-label
          optional
          :model-value="typeof comparison.value === 'number' ? comparison.value : undefined"
          @update:model-value="setValue($event)"
        />
        <input
          v-else-if="source.type === 'date' || source.type === 'text'"
          class="field field--compact condition-value"
          :type="source.type"
          :aria-label="`Valor ${suffix}`"
          :value="comparison.value ?? ''"
          @input="setValue(valueOf($event))"
        />
      </template>
    </div>

    <button
      type="button"
      class="button-quiet button-quiet--icon"
      :aria-label="`Eliminar condición ${number}`"
      title="Eliminar condición"
      @click="emit('remove')"
    >
      <EditorIcon name="close" />
    </button>

    <fieldset
      v-if="operatorSupported && arity === 'list'"
      class="condition-options"
      :aria-label="`Valores ${suffix}`"
    >
      <label v-for="option in options" :key="option.id" class="condition-option">
        <input
          class="choice-control"
          type="checkbox"
          :checked="selectedIds.includes(option.id)"
          @change="toggleOption(option.id)"
        />
        <span>{{ numberedLabel(option) }}</span>
      </label>
    </fieldset>

    <p v-if="error" class="condition-error">{{ definitionErrorMessage({ code: error }) }}</p>
  </li>
</template>

<style scoped>
.condition {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 0.4rem 0.25rem;
}

.condition-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.condition-source {
  flex: 1 1 15rem;
  width: auto;
  min-width: 0;
}

.condition-operator,
.condition-value {
  flex: 1 1 10rem;
  width: auto;
  min-width: 0;
}

.condition-options {
  grid-column: 1;
  display: grid;
  gap: 0.35rem;
  margin: 0;
  padding: 0.25rem 0.65rem;
  border: 0;
  font-size: 0.9375rem;
}

.condition-option {
  display: flex;
  gap: 0.6rem;
  cursor: pointer;
}

.condition-error {
  grid-column: 1 / -1;
  color: var(--red);
  font-size: 0.875rem;
  font-weight: 500;
}
</style>
