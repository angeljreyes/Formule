<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue';
import FormSkeleton from '@/components/FormSkeleton.vue';
import StatusMessage from '@/components/StatusMessage.vue';
import type { FormStatus } from '@/domain';
import { listForms, type FormSummary } from '@/services/formService';

const STATUS_LABELS: Record<FormStatus, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  closed: 'Cerrado',
};

const forms = shallowRef<FormSummary[]>();
const failed = shallowRef(false);
const own = computed(() => forms.value?.filter((form) => !form.sample) ?? []);
const samples = computed(() => forms.value?.filter((form) => form.sample) ?? []);

document.title = 'Formularios – Formule';

async function load() {
  failed.value = false;
  try {
    forms.value = await listForms();
  } catch {
    failed.value = true;
  }
}

onMounted(load);
</script>

<template>
  <main class="page">
    <StatusMessage
      v-if="failed"
      title="No pudimos cargar tus formularios"
      message="El navegador no permitió leer los datos guardados."
    >
      <button type="button" class="button-primary" @click="load">Reintentar</button>
    </StatusMessage>

    <FormSkeleton v-else-if="!forms" />

    <template v-else>
      <header class="list-header">
        <h1 class="list-title">Formularios</h1>
        <RouterLink class="button-primary list-new" :to="{ name: 'form-new' }">
          Nuevo formulario
        </RouterLink>
      </header>

      <p v-if="own.length === 0" class="list-empty">
        Todavía no has creado ninguno. Los que crees se guardarán en este navegador.
      </p>
      <ul v-else class="list">
        <li v-for="form in own" :key="form.id" class="list-item">
          <RouterLink class="list-name" :to="{ name: 'form-edit', params: { id: form.id } }">
            {{ form.title.trim() || 'Formulario sin título' }}
          </RouterLink>
          <span class="list-status" :class="`list-status--${form.status}`">
            {{ STATUS_LABELS[form.status] }}
          </span>
          <span class="list-links">
            <RouterLink class="button-quiet" :to="{ name: 'form-edit', params: { id: form.id } }">
              Editar
            </RouterLink>
            <RouterLink
              v-if="form.status === 'published'"
              class="button-quiet"
              :to="{ name: 'form', params: { id: form.id } }"
            >
              Responder
            </RouterLink>
          </span>
        </li>
      </ul>

      <section class="list-samples">
        <h2 class="list-subtitle">Ejemplos</h2>
        <ul class="list">
          <li v-for="form in samples" :key="form.id" class="list-item">
            <RouterLink class="list-name" :to="{ name: 'form', params: { id: form.id } }">
              {{ form.title }}
            </RouterLink>
            <span class="list-status" :class="`list-status--${form.status}`">
              {{ STATUS_LABELS[form.status] }}
            </span>
            <span class="list-links">
              <RouterLink class="button-quiet" :to="{ name: 'form', params: { id: form.id } }">
                Responder
              </RouterLink>
            </span>
          </li>
        </ul>
      </section>
    </template>
  </main>
</template>

<style scoped>
.list-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2rem;
}

.list-title {
  font-size: clamp(2rem, 1.35rem + 2.3vw, 2.75rem);
  font-weight: 650;
  line-height: 1.12;
  letter-spacing: -0.022em;
}

.list-new {
  padding: 0.65rem 1.25rem;
}

.list-empty {
  max-width: 32em;
  color: var(--subtext);
}

.list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.list-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 0.25rem 1rem;
  padding-block: 0.7rem;
  border-bottom: 1px solid var(--surface0);
}

.list-name {
  color: inherit;
  font-weight: 560;
  overflow-wrap: anywhere;
  text-decoration: none;
}

.list-name:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.list-status {
  color: var(--subtext);
  font-size: 0.875rem;
}

.list-status--published {
  color: var(--mauve);
  font-weight: 500;
}

.list-links {
  display: flex;
  justify-content: flex-end;
  /* Mismo ancho con uno o dos enlaces, para que los estados queden alineados. */
  min-width: 10.25rem;
}

.list-samples {
  margin-top: 3.5rem;
}

.list-subtitle {
  margin-bottom: 0.25rem;
  font-size: 1.0625rem;
  font-weight: 600;
}

@media (max-width: 40rem) {
  .list-item {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .list-name {
    grid-column: 1 / -1;
  }

  .list-links {
    min-width: 0;
  }
}
</style>
