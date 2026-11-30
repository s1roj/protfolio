import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import LoginPage from './pages/LoginPage.vue';
import ProjectsPage from './pages/ProjectsPage.vue';
import { auth, setUnauthorizedHandler } from './api';
import './style.css';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', component: LoginPage, meta: { public: true } },
    { path: '/', component: ProjectsPage },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  if (!to.meta.public && !auth.token) return { path: '/login', query: to.fullPath !== '/' ? { next: to.fullPath } : {} };
  if (to.path === '/login' && auth.token) return '/';
});

setUnauthorizedHandler(() => router.replace('/login'));

createApp(App).use(router).mount('#app');
