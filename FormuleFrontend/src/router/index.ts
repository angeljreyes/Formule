import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Mientras no exista una portada, la raíz lleva al formulario de prueba.
    { path: '/', redirect: '/forms/demo' },
    {
      path: '/forms/:id',
      name: 'form',
      component: () => import('@/views/FormView.vue'),
      props: true,
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

export default router;
