<script setup lang="ts">
import type { Question } from '@/domain';
import AutoTextarea from './AutoTextarea.vue';
import NumberField from './NumberField.vue';
import VisibilityRuleEditor from './VisibilityRuleEditor.vue';

/** Panel que despliega la flecha: regla de visibilidad, texto de ayuda y límites de la respuesta. */
const { question } = defineProps<{ question: Question; questions: Question[] }>();
const emit = defineEmits<{ update: [question: Question] }>();

/** Los cambios corresponden siempre al tipo de la pregunta, comprobado en la plantilla. */
function update(changes: object) {
  emit('update', { ...question, ...changes } as Question);
}

const dateValue = (event: Event) => (event.target as HTMLInputElement).value || undefined;
</script>

<template>
  <div class="settings">
    <section class="settings-section">
      <h2 class="settings-title">Visibilidad</h2>
      <VisibilityRuleEditor
        :question="question"
        :questions="questions"
        @update="update({ visibility: $event })"
      />
    </section>

    <section class="settings-section">
      <h2 class="settings-title">Texto de ayuda</h2>
      <AutoTextarea
        class="settings-help"
        multiline
        aria-label="Texto de ayuda"
        placeholder="Aparece bajo la pregunta"
        :model-value="question.description ?? ''"
        @update:model-value="update({ description: $event || undefined })"
      />
    </section>

    <section v-if="question.type === 'text'" class="settings-section">
      <h2 class="settings-title">Respuesta</h2>
      <label class="settings-check">
        <input
          class="choice-control"
          type="checkbox"
          :checked="question.multiline"
          @change="update({ multiline: question.multiline ? undefined : true })"
        />
        <span>Permitir varias líneas</span>
      </label>
      <div class="settings-row">
        <NumberField
          label="Mínimo de caracteres"
          optional
          :model-value="question.minLength"
          @update:model-value="update({ minLength: $event })"
        />
        <NumberField
          label="Máximo de caracteres"
          optional
          :model-value="question.maxLength"
          @update:model-value="update({ maxLength: $event })"
        />
      </div>
    </section>

    <section v-else-if="question.type === 'multipleChoice'" class="settings-section">
      <h2 class="settings-title">Selecciones</h2>
      <div class="settings-row">
        <NumberField
          label="Mínimo"
          optional
          :model-value="question.minSelections"
          @update:model-value="update({ minSelections: $event })"
        />
        <NumberField
          label="Máximo"
          optional
          :model-value="question.maxSelections"
          @update:model-value="update({ maxSelections: $event })"
        />
      </div>
    </section>

    <section v-else-if="question.type === 'date'" class="settings-section">
      <h2 class="settings-title">Fechas permitidas</h2>
      <div class="settings-row">
        <label class="settings-date">
          Desde
          <input
            class="field field--compact"
            type="date"
            :value="question.minDate ?? ''"
            @change="update({ minDate: dateValue($event) })"
          />
        </label>
        <label class="settings-date">
          Hasta
          <input
            class="field field--compact"
            type="date"
            :value="question.maxDate ?? ''"
            @change="update({ maxDate: dateValue($event) })"
          />
        </label>
      </div>
    </section>
  </div>
</template>

<style scoped>
.settings {
  display: grid;
  gap: 1.5rem;
  padding: 1.1rem 1.1rem 1.25rem;
  border-radius: var(--radius);
  background: color-mix(in oklab, var(--mantle) 55%, var(--base));
}

.settings-section {
  display: grid;
  gap: 0.6rem;
  min-width: 0;
}

.settings-title {
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.4;
}

.settings-help {
  border: 1px solid var(--surface0);
  border-radius: 8px;
  font-size: 0.9375rem;
}

.settings-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem 1.25rem;
  font-size: 0.9375rem;
}

.settings-check {
  display: flex;
  gap: 0.6rem;
  width: fit-content;
  font-size: 0.9375rem;
  cursor: pointer;
}

.settings-date {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
</style>
