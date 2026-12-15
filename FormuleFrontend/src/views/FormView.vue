<script setup lang="ts">
import { shallowRef, watch, watchEffect } from 'vue';
import FormResponder from '@/components/form/FormResponder.vue';
import StatusMessage from '@/components/StatusMessage.vue';
import type { Form, Submission } from '@/domain';
import { fetchForm, submitResponses } from '@/services/formService';

const { id } = defineProps<{ id: string }>();

type LoadState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'failed' }
  | { status: 'ready'; form: Form };

type SubmitState = 'idle' | 'submitting' | 'failed' | 'submitted';

const load = shallowRef<LoadState>({ status: 'loading' });
const submitState = shallowRef<SubmitState>('idle');
/** Cambia para volver a cargar el mismo formulario ("Reintentar"). */
const attempt = shallowRef(0);

watch(
  [() => id, attempt],
  async ([formId], _previous, onCleanup) => {
    let current = true;
    onCleanup(() => (current = false));
    load.value = { status: 'loading' };
    submitState.value = 'idle';
    try {
      const form = await fetchForm(formId);
      if (current) load.value = form ? { status: 'ready', form } : { status: 'notFound' };
    } catch {
      if (current) load.value = { status: 'failed' };
    }
  },
  { immediate: true },
);

watchEffect(() => {
  document.title = load.value.status === 'ready' ? `${load.value.form.title} – Formule` : 'Formule';
});

async function onSubmit(submission: Submission) {
  submitState.value = 'submitting';
  try {
    await submitResponses(submission);
    submitState.value = 'submitted';
  } catch {
    submitState.value = 'failed';
  }
}
</script>

<template>
  <main class="page">
    <div v-if="load.status === 'loading'" class="skeleton" role="status">
      <span class="visually-hidden">Cargando formulario…</span>
      <div class="skeleton-title"></div>
      <div class="skeleton-line"></div>
      <div v-for="n in 3" :key="n" class="skeleton-question">
        <div class="skeleton-line skeleton-line--question"></div>
        <div class="skeleton-field"></div>
      </div>
    </div>

    <StatusMessage
      v-else-if="load.status === 'notFound'"
      title="No encontramos este formulario"
      message="Revisa el enlace que te compartieron. Puede que esté incompleto o que el formulario se haya eliminado."
    />

    <StatusMessage
      v-else-if="load.status === 'failed'"
      title="No pudimos cargar el formulario"
      message="Revisa tu conexión e inténtalo de nuevo."
    >
      <button type="button" class="button-primary" @click="attempt++">Reintentar</button>
    </StatusMessage>

    <StatusMessage
      v-else-if="load.form.status !== 'published'"
      :title="load.form.title"
      :message="
        load.form.status === 'closed'
          ? 'Este formulario ya no acepta respuestas.'
          : 'Este formulario todavía no está disponible.'
      "
    />

    <StatusMessage
      v-else-if="submitState === 'submitted'"
      title="Respuestas enviadas"
      message="Gracias por responder. Ya puedes cerrar esta página."
      focus-on-mount
    />

    <FormResponder
      v-else
      :key="load.form.id"
      :form="load.form"
      :submitting="submitState === 'submitting'"
      :submit-failed="submitState === 'failed'"
      @submit="onSubmit"
    />
  </main>
</template>

<style scoped>
.page {
  width: 100%;
  max-width: 42rem;
  margin-inline: auto;
  padding: clamp(3rem, 9vw, 6.5rem) 1.25rem 6rem;
}

/* Esqueleto de carga: misma estructura que el formulario, sin animación. */
.skeleton {
  padding-inline-start: 2.75rem;
}

.skeleton > * {
  border-radius: 6px;
  background: var(--mantle);
}

.skeleton-title {
  width: 70%;
  height: 2.6rem;
}

.skeleton-line {
  width: 55%;
  height: 1rem;
  margin-top: 1.25rem;
  border-radius: 6px;
  background: var(--mantle);
}

.skeleton-question {
  margin-top: 4rem;
  background: none;
}

.skeleton-line--question {
  width: 45%;
  height: 1.25rem;
  margin-top: 0;
}

.skeleton-field {
  height: 3rem;
  margin-top: 1.1rem;
  border-radius: var(--radius);
  background: var(--mantle);
}

@media (max-width: 40rem) {
  .skeleton {
    padding-inline-start: 1.75rem;
  }
}
</style>
