<script setup lang="ts">
import { shallowRef, watch, watchEffect } from 'vue';
import FormResponder from '@/components/form/FormResponder.vue';
import FormSkeleton from '@/components/FormSkeleton.vue';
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
    <FormSkeleton v-if="load.status === 'loading'" />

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
