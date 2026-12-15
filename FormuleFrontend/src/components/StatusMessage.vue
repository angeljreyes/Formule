<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';

const { focusOnMount = false } = defineProps<{
  title: string;
  message: string;
  /** Lleva el foco al título al aparecer, para anunciar un cambio de pantalla (p. ej. tras enviar). */
  focusOnMount?: boolean;
}>();

const heading = useTemplateRef<HTMLHeadingElement>('heading');

onMounted(() => {
  if (focusOnMount) heading.value?.focus();
});
</script>

<template>
  <section class="status">
    <h1 ref="heading" class="status-title" tabindex="-1">{{ title }}</h1>
    <p class="status-message">{{ message }}</p>
    <div v-if="$slots.default" class="status-actions">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.status {
  /* Alineado con la columna de texto del formulario (a la derecha del riel). */
  padding-top: clamp(2rem, 10vh, 6rem);
  padding-inline-start: 2.75rem;
}

@media (max-width: 40rem) {
  .status {
    padding-inline-start: 1.75rem;
  }
}

.status-title {
  max-width: 20ch;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 1.3rem + 1.6vw, 2.45rem);
  font-weight: 620;
  font-variation-settings: 'opsz' 72;
  line-height: 1.1;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.status-title:focus {
  outline: none;
}

.status-message {
  max-width: 32em;
  margin-top: 1rem;
  color: var(--subtext);
  font-size: 1.0625rem;
}

.status-actions {
  margin-top: 2rem;
}
</style>
