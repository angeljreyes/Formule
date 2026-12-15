<script setup lang="ts">
import { computed, useId } from 'vue';
import type { ScaleQuestion } from '@/domain';

const { question } = defineProps<{ question: ScaleQuestion }>();
const model = defineModel<number>();
const emit = defineEmits<{ leave: [] }>();

/** Hasta este número de valores la escala se muestra como botones; con más, como slider. */
const MAX_SEGMENTS = 11;

const name = useId();
const sliderId = useId();

/** Valores posibles: `min + k * step`. Redondea para evitar arrastrar errores de punto flotante. */
const values = computed(() => {
  const { min, max, step } = question;
  const count = Math.floor((max - min) / step + 1e-9) + 1;
  return Array.from({ length: count }, (_, k) => Number((min + k * step).toFixed(10)));
});
const segmented = computed(() => values.value.length <= MAX_SEGMENTS);
/** En pantallas angostas, las escalas largas (p. ej. 0–10) se reparten en dos filas. */
const segmentColumns = computed(() => ({
  '--columns': values.value.length,
  '--columns-narrow':
    values.value.length > 6 ? Math.ceil(values.value.length / 2) : values.value.length,
}));
const hasLabels = computed(() => Boolean(question.minLabel || question.maxLabel));

/** Posición del slider sin respuesta: el centro, pero el pulgar se oculta hasta que se interactúa. */
const sliderValue = computed(
  () => model.value ?? values.value[Math.floor(values.value.length / 2)],
);
const sliderFill = computed(() => {
  if (model.value === undefined) return '0%';
  const { min, max } = question;
  return `${((model.value - min) / (max - min)) * 100}%`;
});

function select(value: number) {
  model.value = value;
  emit('leave');
}

function onSlide(event: Event) {
  model.value = Number((event.target as HTMLInputElement).value);
}

function clear() {
  model.value = undefined;
  emit('leave');
}
</script>

<template>
  <div class="scale">
    <div v-if="segmented" class="scale-segments" :style="segmentColumns">
      <label v-for="value in values" :key="value" class="scale-segment">
        <input
          class="visually-hidden"
          type="radio"
          :name="name"
          :value="value"
          :checked="model === value"
          @change="select(value)"
        />
        <span>{{ value }}</span>
      </label>
    </div>

    <div v-else class="scale-slider" :class="{ 'scale-slider--unset': model === undefined }">
      <div class="scale-slider-track">
        <label class="visually-hidden" :for="sliderId">Valor</label>
        <input
          :id="sliderId"
          class="scale-slider-input"
          type="range"
          :min="question.min"
          :max="question.max"
          :step="question.step"
          :value="sliderValue"
          :aria-valuetext="model === undefined ? 'Sin responder' : String(model)"
          :style="{ '--fill': sliderFill }"
          @input="onSlide"
          @change="emit('leave')"
          @blur="emit('leave')"
        />
        <div v-if="hasLabels" class="scale-labels" aria-hidden="true">
          <span>{{ question.minLabel }}</span>
          <span>{{ question.maxLabel }}</span>
        </div>
      </div>
      <output class="scale-slider-value" :for="sliderId">
        {{ model ?? 'Sin responder' }}
      </output>
    </div>

    <div v-if="segmented && hasLabels" class="scale-labels" aria-hidden="true">
      <span>{{ question.minLabel }}</span>
      <span>{{ question.maxLabel }}</span>
    </div>

    <button
      v-if="!question.required && model !== undefined"
      type="button"
      class="link-button scale-clear"
      @click="clear"
    >
      Quitar respuesta
    </button>
  </div>
</template>

<style scoped>
.scale-segments {
  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  gap: 0.375rem;
}

@media (max-width: 40rem) {
  .scale-segments {
    grid-template-columns: repeat(var(--columns-narrow), minmax(0, 1fr));
  }
}

.scale-segment {
  display: grid;
  place-items: center;
  height: 2.75rem;
  border: 1px solid var(--surface0);
  border-radius: 8px;
  background: var(--mantle);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease;
}

.scale-segment:hover {
  border-color: var(--surface1);
}

.scale-segment:has(:checked) {
  border-color: var(--mauve);
  background: var(--mauve);
  color: var(--on-accent);
}

.scale-segment:has(:focus-visible) {
  outline: 2px solid var(--mauve);
  outline-offset: 2px;
}

.scale-labels {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 0.5rem;
  color: var(--subtext);
  font-size: 0.875rem;
}

.scale-labels > :last-child {
  text-align: end;
}

.scale-slider {
  display: flex;
  align-items: flex-start;
  gap: 1.25rem;
}

.scale-slider-track {
  flex: 1;
  min-width: 0;
}

.scale-slider-input {
  display: block;
  width: 100%;
  height: 1.5rem;
  margin: 0;
  background: transparent;
  appearance: none;
  cursor: pointer;
}

.scale-slider-input::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 2px;
  background: linear-gradient(to right, var(--mauve) var(--fill), var(--surface0) var(--fill));
}

.scale-slider-input::-moz-range-track {
  height: 4px;
  border-radius: 2px;
  background: linear-gradient(to right, var(--mauve) var(--fill), var(--surface0) var(--fill));
}

.scale-slider-input::-webkit-slider-thumb {
  appearance: none;
  width: 1.15rem;
  height: 1.15rem;
  margin-top: calc((4px - 1.15rem) / 2);
  border: 3px solid var(--base);
  border-radius: 50%;
  background: var(--mauve);
  box-shadow: 0 0 0 1px var(--mauve);
}

.scale-slider-input::-moz-range-thumb {
  width: 1.15rem;
  height: 1.15rem;
  border: 3px solid var(--base);
  border-radius: 50%;
  background: var(--mauve);
  box-shadow: 0 0 0 1px var(--mauve);
}

.scale-slider--unset .scale-slider-input::-webkit-slider-thumb {
  opacity: 0;
}

.scale-slider--unset .scale-slider-input::-moz-range-thumb {
  opacity: 0;
}

.scale-slider-input:focus-visible {
  outline: none;
}

.scale-slider-input:focus-visible::-webkit-slider-thumb {
  opacity: 1;
  box-shadow: 0 0 0 4px var(--mauve-ring);
}

.scale-slider-input:focus-visible::-moz-range-thumb {
  opacity: 1;
  box-shadow: 0 0 0 4px var(--mauve-ring);
}

.scale-slider-value {
  min-width: 7.5rem;
  line-height: 1.5rem;
  color: var(--subtext);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.scale-slider:not(.scale-slider--unset) .scale-slider-value {
  color: var(--text);
  font-weight: 600;
}

.scale-clear {
  margin-top: 0.5rem;
}
</style>
