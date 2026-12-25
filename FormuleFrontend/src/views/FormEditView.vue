<script setup lang="ts">
import { shallowRef, watch } from 'vue';
import FormEditorSession from '@/components/editor/FormEditorSession.vue';
import FormSkeleton from '@/components/FormSkeleton.vue';
import StatusMessage from '@/components/StatusMessage.vue';
import type { Form } from '@/domain';
import { fetchEditableForm } from '@/services/formService';

const { id } = defineProps<{ id: string }>();

type LoadState = { status: 'loading' | 'notFound' | 'failed' } | { status: 'ready'; form: Form };

const load = shallowRef<LoadState>({ status: 'loading' });
/** Cambia para volver a cargar el mismo formulario ("Reintentar"). */
const attempt = shallowRef(0);

watch(
  [() => id, attempt],
  async ([formId], _previous, onCleanup) => {
    let current = true;
    onCleanup(() => (current = false));
    load.value = { status: 'loading' };
    try {
      const form = await fetchEditableForm(formId);
      if (current) load.value = form ? { status: 'ready', form } : { status: 'notFound' };
    } catch {
      if (current) load.value = { status: 'failed' };
    }
  },
  { immediate: true },
);

document.title = 'Editar formulario – Formule';
</script>

<template>
  <main class="page">
    <FormSkeleton v-if="load.status === 'loading'" />

    <StatusMessage
      v-else-if="load.status === 'notFound'"
      title="No encontramos este formulario"
      message="Puede que el enlace esté incompleto o que el formulario se haya creado en otro navegador. Los formularios de ejemplo no se pueden editar."
    >
      <RouterLink class="button-primary" :to="{ name: 'form-list' }">Ver formularios</RouterLink>
    </StatusMessage>

    <StatusMessage
      v-else-if="load.status === 'failed'"
      title="No pudimos cargar el formulario"
      message="Inténtalo de nuevo."
    >
      <button type="button" class="button-primary" @click="attempt++">Reintentar</button>
    </StatusMessage>

    <FormEditorSession v-else-if="load.status === 'ready'" :key="load.form.id" :form="load.form" />
  </main>
</template>
