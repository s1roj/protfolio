<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { api, errorText } from '../api';

const SLOT_COUNT = 16;
const props = defineProps({ project: { type: Object, required: true } });
const emit = defineEmits(['changed', 'removed']);

const form = reactive({});
const saving = ref(false);
const message = ref('');
const error = ref('');
const confirmDelete = ref(false);
const confirmFull = ref(false);

function fill(p) {
  Object.assign(form, {
    url: p.url, name: p.name, subtitle: p.subtitle, about: p.about, color: p.color,
    features: (p.features || []).join('\n'), show: !p.hidden, auto_refresh: p.auto_refresh,
    slot: p.slot === null ? '' : String(p.slot),
  });
  confirmDelete.value = confirmFull.value = false;
}
watch(() => props.project._id, () => { fill(props.project); message.value = error.value = ''; }, { immediate: true });
// navbatdagi ish tugaganda saytdan olingan nom va tavsif formaga tushsin
watch(() => props.project.status, (now, before) => { if (before === 'processing' && now !== 'processing') fill(props.project); });

const processing = computed(() => props.project.status === 'processing');
const shotUrl = computed(() => props.project.screenshot);
const pad = (n) => String(n).padStart(2, '0');
const shotDate = computed(() => {
  if (!props.project.screenshot_at) return null;
  const d = new Date(props.project.screenshot_at);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
});

async function run(fn, okText) {
  saving.value = true; error.value = ''; message.value = '';
  try {
    await fn();
    message.value = okText;
    emit('changed');
  } catch (err) {
    error.value = errorText(err);
  } finally {
    saving.value = false;
  }
}

function save() {
  return run(() => api.patch(`/admin/projects/${props.project._id}`, {
    url: form.url, name: form.name, subtitle: form.subtitle, about: form.about, color: form.color,
    features: form.features.split('\n').map((s) => s.trim()).filter(Boolean),
    hidden: !form.show, auto_refresh: form.auto_refresh,
    slot: form.slot === '' ? null : Number(form.slot),
  }), 'Saqlandi');
}

function refresh(mode) {
  confirmFull.value = false;
  return run(() => api.post(`/admin/projects/${props.project._id}/refresh`, { mode }),
    mode === 'full' ? "Saytdan qayta o'qilmoqda" : 'Rasm yangilanmoqda');
}

function upload(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const data = new FormData();
  data.append('image', file);
  return run(() => api.post(`/admin/projects/${props.project._id}/screenshot`, data), "Rasm yuklandi. Haftalik yangilash o'chirildi, aks holda u rasmingizni almashtirib yuboradi");
}

async function remove() {
  saving.value = true; error.value = '';
  try {
    await api.delete(`/admin/projects/${props.project._id}`);
    emit('removed');
  } catch (err) {
    error.value = errorText(err);
    saving.value = false;
  }
}
</script>

<template>
  <form class="grid gap-4" @submit.prevent="save">
    <div class="overflow-hidden rounded-xl border border-line bg-[#e9dcc7]">
      <div class="relative aspect-[1.6]">
        <img v-if="shotUrl" :src="shotUrl" alt="" class="absolute inset-0 h-full w-full object-cover" :class="{ 'opacity-40': processing }" />
        <div v-if="processing" class="absolute inset-0 grid place-items-center text-center">
          <div class="grid justify-items-center gap-2">
            <span class="h-7 w-7 animate-spin rounded-full border-[3px] border-accent border-t-transparent" aria-hidden="true"></span>
            <span class="text-sm font-semibold">Sayt ochilib, rasmga olinmoqda…</span>
          </div>
        </div>
        <div v-else-if="!shotUrl" class="absolute inset-0 grid place-items-center text-sm text-muted">Rasm yo'q</div>
      </div>
    </div>

    <div class="flex flex-wrap gap-2 text-[13px]">
      <span v-if="project.embeddable === true" class="rounded-full bg-ok/10 px-2.5 py-1 font-semibold text-ok">Xona ichida ochiladi</span>
      <span v-else-if="project.embeddable === false" class="rounded-full bg-muted/10 px-2.5 py-1 font-semibold text-muted" title="Sayt boshqa sayt ichida ochilishiga ruxsat bermaydi">Yangi oynada ochiladi</span>
      <span v-if="shotDate" class="rounded-full bg-muted/10 px-2.5 py-1 text-muted">Rasm: {{ shotDate }}</span>
    </div>
    <p v-if="project.error" class="rounded-xl bg-danger/8 px-3 py-2 text-sm font-semibold text-danger" role="alert">{{ project.error }}</p>

    <label class="field">
      <span>Sayt manzili</span>
      <input v-model="form.url" class="input" inputmode="url" autocapitalize="none" required />
    </label>
    <div class="grid gap-4 sm:grid-cols-[1fr_auto]">
      <label class="field">
        <span>Nomi</span>
        <input v-model="form.name" class="input" maxlength="60" />
      </label>
      <label class="field">
        <span>Rangi</span>
        <span class="flex h-[42px] items-center gap-2 rounded-xl border border-line bg-white px-2">
          <input v-model="form.color" type="color" class="h-7 w-9 cursor-pointer border-0 bg-transparent p-0" aria-label="Rang tanlash" />
          <input v-model="form.color" class="w-[84px] font-mono text-sm outline-none" maxlength="7" aria-label="Rang kodi" />
        </span>
      </label>
    </div>
    <label class="field">
      <span>Qisqa yozuv (plakat ostida)</span>
      <input v-model="form.subtitle" class="input" maxlength="90" />
    </label>
    <label class="field">
      <span>Tavsif</span>
      <textarea v-model="form.about" class="input min-h-[84px]" maxlength="400" rows="3"></textarea>
    </label>
    <label class="field">
      <span>Imkoniyatlar (har qatorga bittadan, 6 tagacha)</span>
      <textarea v-model="form.features" class="input min-h-[84px]" rows="3"></textarea>
    </label>
    <label class="field">
      <span>Joyi</span>
      <select v-model="form.slot" class="input">
        <option value="">Omborda (xonada emas)</option>
        <option v-for="i in SLOT_COUNT" :key="i" :value="String(i - 1)">{{ i }}-joy</option>
      </select>
    </label>
    <div class="grid gap-2">
      <label class="flex items-center gap-2.5"><input v-model="form.show" type="checkbox" class="h-4 w-4 accent-accent" /> Xonada ko'rsatish</label>
      <label class="flex items-center gap-2.5"><input v-model="form.auto_refresh" type="checkbox" class="h-4 w-4 accent-accent" /> Rasmni har hafta avtomatik yangilash</label>
    </div>

    <p v-if="message" class="text-sm font-semibold text-ok" role="status">{{ message }}</p>
    <p v-if="error" class="text-sm font-semibold text-danger" role="alert">{{ error }}</p>

    <div class="flex flex-wrap gap-2">
      <button class="btn btn-primary" :disabled="saving">Saqlash</button>
      <button type="button" class="btn" :disabled="saving || processing" @click="refresh('shot')">Rasmni yangilash</button>
      <label class="btn cursor-pointer" :class="{ 'pointer-events-none opacity-50': saving }">
        Rasm yuklash
        <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="upload" />
      </label>
    </div>

    <div class="grid gap-2 border-t border-line pt-4">
      <div v-if="!confirmFull">
        <button type="button" class="btn" :disabled="saving || processing" @click="confirmFull = true">Nom va tavsifni saytdan qayta olish</button>
      </div>
      <div v-else class="flex flex-wrap items-center gap-2 text-sm">
        <span>Qo'lda yozganlaringiz saytdagisi bilan almashadi.</span>
        <button type="button" class="btn" @click="refresh('full')">Ha, qayta olish</button>
        <button type="button" class="btn" @click="confirmFull = false">Bekor qilish</button>
      </div>
      <div v-if="!confirmDelete">
        <button type="button" class="btn btn-danger" :disabled="saving" @click="confirmDelete = true">O'chirish</button>
      </div>
      <div v-else class="flex flex-wrap items-center gap-2 text-sm">
        <span class="font-semibold text-danger">Loyiha va rasmi butunlay o'chiriladi.</span>
        <button type="button" class="btn btn-danger" @click="remove">Ha, o'chirish</button>
        <button type="button" class="btn" @click="confirmDelete = false">Bekor qilish</button>
      </div>
    </div>
  </form>
</template>
