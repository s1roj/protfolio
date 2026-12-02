<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, auth, errorText } from '../api';

const router = useRouter();
const route = useRoute();
const username = ref('');
const password = ref('');
const error = ref('');
const busy = ref(false);

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    const { data } = await api.post('/auth/login', { username: username.value, password: password.value });
    auth.set(data.token);
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : '/';
    router.replace(next);
  } catch (err) {
    error.value = errorText(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="grid min-h-dvh place-items-center p-4">
    <form class="card grid w-full max-w-sm gap-4 p-7" @submit.prevent="submit">
      <div>
        <img src="/favicon.svg" width="44" height="44" alt="" class="mb-3 rounded-lg" />
        <h1 class="font-display text-[28px] leading-tight font-bold tracking-tight">Portfolio</h1>
        <p class="text-muted">Boshqaruv paneliga kirish</p>
      </div>
      <label class="field">
        <span>Login</span>
        <input v-model="username" class="input" autocomplete="username" autocapitalize="none" required />
      </label>
      <label class="field">
        <span>Parol</span>
        <input v-model="password" class="input" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="error" class="text-sm font-semibold text-danger" role="alert">{{ error }}</p>
      <button class="btn btn-primary h-11" :disabled="busy">{{ busy ? 'Kirilmoqda…' : 'Kirish' }}</button>
    </form>
  </main>
</template>
