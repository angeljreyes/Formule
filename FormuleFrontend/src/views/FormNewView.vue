<script setup lang="ts">
import { onMounted, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import FormSkeleton from '@/components/FormSkeleton.vue';
import StatusMessage from '@/components/StatusMessage.vue';
import { createForm } from '@/services/formService';

const router = useRouter();
const failed = shallowRef(false);

document.title = 'Nuevo formulario – Formule';

async function create() {
  failed.value = false;
  try {
    const { id } = await createForm();
    // Reemplaza la entrada del historial: volver atrás no debe crear otro formulario.
    await router.replace({ name: 'form-edit', params: { id } });
  } catch {
    failed.value = true;
  }
}

onMounted(create);
</script>

<template>
  <main class="page">
    <StatusMessage
      v-if="failed"
      title="No pudimos crear el formulario"
      message="El navegador no permitió guardarlo. Puede que no quede espacio o que el almacenamiento esté bloqueado."
    >
      <button type="button" class="button-primary" @click="create">Reintentar</button>
    </StatusMessage>
    <FormSkeleton v-else />
  </main>
</template>
