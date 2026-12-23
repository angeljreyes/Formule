<script setup lang="ts">
import type { SaveStatus } from '@/composables/useAutosave';
import type { Form } from '@/domain';

defineProps<{
  /** Formulario con el que empieza la edición. Los cambios posteriores se emiten con `change`. */
  initialForm: Form;
  saveStatus: SaveStatus;
}>();
defineEmits<{
  change: [form: Form];
  retrySave: [];
}>();
</script>

<template>
  <div></div>
</template>
