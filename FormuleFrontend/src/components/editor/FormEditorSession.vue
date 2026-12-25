<script setup lang="ts">
import { shallowRef } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import { useAutosave } from '@/composables/useAutosave';
import type { Form } from '@/domain';
import { saveForm } from '@/services/formService';
import FormEditor from './FormEditor.vue';

/** Une el editor con el guardado automático de un formulario ya cargado. */
const { form } = defineProps<{ form: Form }>();

const draft = shallowRef(form);
const { status, flush } = useAutosave(draft, saveForm);

onBeforeRouteLeave(async () => {
  await flush();
  if (status.value !== 'failed') return true;
  return window.confirm('No se pudieron guardar los últimos cambios. ¿Salir de todos modos?');
});
</script>

<template>
  <FormEditor
    :initial-form="form"
    :save-status="status"
    @change="draft = $event"
    @retry-save="flush"
  />
</template>
