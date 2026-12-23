<template>
  <div class="skeleton" role="status">
    <span class="visually-hidden">Cargando…</span>
    <div class="skeleton-title"></div>
    <div class="skeleton-line"></div>
    <div v-for="n in 3" :key="n" class="skeleton-question">
      <div class="skeleton-line skeleton-line--question"></div>
      <div class="skeleton-field"></div>
    </div>
  </div>
</template>

<style scoped>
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
