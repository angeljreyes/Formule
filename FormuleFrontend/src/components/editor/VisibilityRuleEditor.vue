<script setup lang="ts">
import { computed } from 'vue';
import {
  createComparison,
  fromFlatRule,
  toFlatRule,
  validateComparison,
  type Comparison,
  type FlatRule,
  type Question,
  type VisibilityRule,
} from '@/domain';
import ConditionRow from './ConditionRow.vue';
import EditorIcon from './EditorIcon.vue';

const { question, questions } = defineProps<{
  question: Question;
  /** Todas las preguntas del formulario, en orden. */
  questions: Question[];
}>();
/** `undefined` elimina la regla. */
const emit = defineEmits<{ update: [rule: VisibilityRule | undefined] }>();

const EMPTY_RULE: FlatRule = { action: 'show', logic: 'and', comparisons: [] };

const questionsById = computed(() => new Map(questions.map((item) => [item.id, item])));
const sources = computed(() => questions.filter((item) => item.order < question.order));
/** `undefined` si la regla tiene grupos anidados, que este editor no sabe mostrar. */
const rule = computed(() => (question.visibility ? toFlatRule(question.visibility) : EMPTY_RULE));
const rows = computed(() =>
  (rule.value?.comparisons ?? []).map((comparison) => ({
    comparison,
    source: questionsById.value.get(comparison.questionId),
    error: validateComparison(comparison, question, questionsById.value),
  })),
);

function change(changes: Partial<FlatRule>) {
  if (rule.value) emit('update', fromFlatRule({ ...rule.value, ...changes }));
}

const valueOf = (event: Event) => (event.target as HTMLSelectElement).value;

function setComparisons(edit: (comparisons: Comparison[]) => Comparison[]) {
  if (rule.value) change({ comparisons: edit(rule.value.comparisons) });
}

/** La condición nueva parte de la pregunta inmediatamente anterior, la más probable. */
function add() {
  const source = sources.value.at(-1);
  if (source) setComparisons((comparisons) => [...comparisons, createComparison(source)]);
}
</script>

<template>
  <div class="rule">
    <template v-if="!rule">
      <p class="rule-note">
        Esta regla combina grupos de condiciones y no se puede editar aquí. Puedes quitarla y crear
        otra.
      </p>
      <button type="button" class="button-quiet rule-button" @click="emit('update', undefined)">
        Quitar regla
      </button>
    </template>

    <template v-else>
      <p v-if="rows.length === 0" class="rule-note">
        {{
          sources.length === 0
            ? 'La primera pregunta siempre se muestra, porque las reglas dependen de preguntas anteriores.'
            : 'Esta pregunta siempre se muestra. Agrega una condición para que dependa de respuestas anteriores.'
        }}
      </p>

      <template v-else>
        <div class="rule-sentence">
          <select
            class="field field--compact rule-select"
            aria-label="Acción"
            :value="rule.action"
            @change="change({ action: valueOf($event) as FlatRule['action'] })"
          >
            <option value="show">Mostrar</option>
            <option value="hide">Ocultar</option>
          </select>
          <template v-if="rows.length === 1">esta pregunta si se cumple esta condición:</template>
          <template v-else>
            esta pregunta si se cumplen
            <select
              class="field field--compact rule-select"
              aria-label="Condiciones necesarias"
              :value="rule.logic"
              @change="change({ logic: valueOf($event) as FlatRule['logic'] })"
            >
              <option value="and">todas</option>
              <option value="or">alguna</option>
            </select>
            de estas condiciones:
          </template>
        </div>

        <ol class="rule-conditions">
          <!-- Las comparaciones no tienen identidad propia: su posición es su clave. -->
          <ConditionRow
            v-for="(row, index) in rows"
            :key="index"
            :comparison="row.comparison"
            :number="index + 1"
            :sources="sources"
            :source="row.source"
            :error="row.error"
            @update="
              (next) => setComparisons((all) => all.map((item, i) => (i === index ? next : item)))
            "
            @remove="setComparisons((all) => all.filter((_, i) => i !== index))"
          />
        </ol>
      </template>

      <button v-if="sources.length > 0" type="button" class="button-quiet rule-button" @click="add">
        <EditorIcon name="plus" />
        Agregar condición
      </button>
    </template>
  </div>
</template>

<style scoped>
.rule {
  display: grid;
  gap: 0.6rem;
}

.rule-note {
  max-width: 36em;
  color: var(--subtext);
  font-size: 0.9375rem;
}

.rule-sentence {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.5rem;
  font-size: 0.9375rem;
}

.rule-select {
  width: auto;
}

.rule-conditions {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.rule-button {
  justify-self: start;
  margin-inline-start: -0.65rem;
}
</style>
