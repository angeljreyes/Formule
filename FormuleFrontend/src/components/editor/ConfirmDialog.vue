<script setup lang="ts">
import { onBeforeUnmount, onMounted, useId, useTemplateRef } from 'vue';

/** Diálogo modal que está abierto mientras el componente exista. */
defineProps<{ title: string; confirmLabel: string }>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();

const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const titleId = useId();

onMounted(() => dialog.value?.showModal());
// Cerrarlo antes de quitarlo devuelve el foco a donde estaba.
onBeforeUnmount(() => dialog.value?.close());
</script>

<template>
  <dialog
    ref="dialog"
    class="dialog"
    :aria-labelledby="titleId"
    @cancel.prevent="emit('cancel')"
    @click.self="emit('cancel')"
  >
    <div class="dialog-content">
      <h2 :id="titleId" class="dialog-title">{{ title }}</h2>
      <slot />
      <div class="dialog-actions">
        <button type="button" class="button-quiet" autofocus @click="emit('cancel')">
          Cancelar
        </button>
        <button type="button" class="button-primary dialog-confirm" @click="emit('confirm')">
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.dialog {
  width: min(28rem, calc(100vw - 2.5rem));
  padding: 0;
  border: 1px solid var(--surface0);
  border-radius: var(--radius);
  background: var(--base);
  color: var(--text);
}

.dialog::backdrop {
  background: color-mix(in oklab, var(--crust) 40%, rgb(0 0 0 / 45%));
}

.dialog-content {
  display: grid;
  gap: 0.75rem;
  padding: 1.5rem;
}

.dialog-title {
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.3;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.dialog-confirm {
  padding: 0.55rem 1.15rem;
  background: var(--red);
}

.dialog-confirm:hover {
  background: color-mix(in oklab, var(--red) 88%, var(--text));
}
</style>
