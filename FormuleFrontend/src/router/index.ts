import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/forms' },
    { path: '/forms', name: 'form-list', component: () => import('@/views/FormListView.vue') },
    { path: '/forms/new', name: 'form-new', component: () => import('@/views/FormNewView.vue') },
    {
      path: '/forms/:id/edit',
      name: 'form-edit',
      component: () => import('@/views/FormEditView.vue'),
      props: true,
    },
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
