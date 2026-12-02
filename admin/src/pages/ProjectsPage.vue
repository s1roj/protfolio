<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api, auth, errorText } from '../api';
import FloorPlan from '../components/FloorPlan.vue';
import ProjectEditor from '../components/ProjectEditor.vue';

const router = useRouter();
const projects = ref([]);
const loadError = ref('');
const selectedSlot = ref(null);
const selectedId = ref(null);
const newUrl = ref('');
const newKind = ref('site');
const newName = ref('');
const adding = ref(false);
const addError = ref('');
let timer = null;

async function load() {
  try {
    projects.value = (await api.get('/admin/projects')).data;
    loadError.value = '';
  } catch (err) {
    loadError.value = errorText(err);
  }
}

// avtomatika ishlayotganda ro'yxat o'zi yangilanib turadi
watch(() => projects.value.some((p) => p.status === 'processing'), (busy) => {
  clearInterval(timer);
  if (busy) timer = setInterval(load, 2500);
});
onMounted(load);
onBeforeUnmount(() => clearInterval(timer));

const placed = computed(() => projects.value.filter((p) => p.slot !== null).length);
const stored = computed(() => projects.value.filter((p) => p.slot === null));
const current = computed(() => {
  if (selectedId.value) return projects.value.find((p) => p._id === selectedId.value) || null;
  if (selectedSlot.value !== null) return projects.value.find((p) => p.slot === selectedSlot.value) || null;
  return null;
});

function selectSlot(i) { selectedSlot.value = i; selectedId.value = null; addError.value = ''; }
function selectProject(p) { selectedId.value = p._id; selectedSlot.value = p.slot; }

async function addSite() {
  adding.value = true; addError.value = '';
  try {
    const body = newKind.value === 'gallery'
      ? { kind: 'gallery', name: newName.value, slot: selectedSlot.value }
      : { url: newUrl.value, slot: selectedSlot.value };
    const { data } = await api.post('/admin/projects', body);
    newUrl.value = newName.value = '';
    await load();
    selectProject(data);
  } catch (err) {
    addError.value = errorText(err);
  } finally {
    adding.value = false;
  }
}

async function placeStored(p) {
  try {
    await api.patch(`/admin/projects/${p._id}`, { slot: selectedSlot.value });
    await load();
    selectProject({ ...p, slot: selectedSlot.value });
  } catch (err) {
    addError.value = errorText(err);
  }
}

async function onChanged() {
  await load();
  if (current.value) selectedSlot.value = current.value.slot;
}
function onRemoved() { selectedId.value = null; load(); }

function logout() { auth.clear(); router.replace('/login'); }
</script>

<template>
  <div class="min-h-dvh">
    <header class="sticky top-0 z-10 border-b border-line bg-page/90 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
        <div class="flex items-center gap-2">
          <img src="/favicon.svg" width="28" height="28" alt="" class="rounded-md" />
          <span class="font-display text-lg font-bold tracking-tight">Portfolio</span>
          <span class="text-sm text-muted">boshqaruv</span>
        </div>
        <nav class="flex items-center gap-2">
          <a href="/" target="_blank" rel="noopener" class="btn">Saytni ochish</a>
          <button class="btn" @click="logout">Chiqish</button>
        </nav>
      </div>
    </header>

    <main class="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[minmax(0,1fr)_420px]">
      <section class="grid content-start gap-5">
        <div class="card p-4 sm:p-5">
          <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h1 class="font-display text-xl font-bold tracking-tight">Xona</h1>
            <p class="text-sm text-muted">{{ placed }} / 16 joy band. Joyni tanlang.</p>
          </div>
          <p v-if="loadError" class="mb-3 text-sm font-semibold text-danger" role="alert">{{ loadError }}</p>
          <FloorPlan :projects="projects" :selected="selectedSlot" @select="selectSlot" />
        </div>

        <div class="card p-4 sm:p-5">
          <h2 class="mb-1 font-display text-base font-bold">Ombor</h2>
          <p class="mb-3 text-sm text-muted">Xonadan olingan yoki almashtirilgan saytlar shu yerda turadi.</p>
          <p v-if="!stored.length" class="text-sm text-muted">Ombor bo'sh.</p>
          <ul v-else class="grid gap-2 sm:grid-cols-2">
            <li v-for="p in stored" :key="p._id">
              <button
                class="flex w-full items-center gap-3 rounded-xl border border-line bg-white/60 p-2 text-left hover:bg-white"
                :class="{ 'ring-2 ring-accent': selectedId === p._id }"
                @click="selectProject(p)"
              >
                <img v-if="p.screenshot" :src="p.screenshot" alt="" class="h-10 w-16 shrink-0 rounded-md object-cover" />
                <span v-else class="h-10 w-16 shrink-0 rounded-md" :style="{ background: p.color }"></span>
                <span class="min-w-0">
                  <span class="block truncate font-semibold">{{ p.name || p.url }}</span>
                  <span class="block truncate text-[13px] text-muted">{{ p.subtitle }}</span>
                </span>
              </button>
            </li>
          </ul>
        </div>
      </section>

      <aside class="card h-fit p-4 sm:p-5 lg:sticky lg:top-20">
        <template v-if="current">
          <h2 class="mb-4 font-display text-base font-bold">
            {{ current.slot !== null ? `${current.slot + 1}-joy` : 'Omborda' }}
            <span class="font-sans font-semibold text-muted"> · {{ current.name || current.url }}</span>
          </h2>
          <ProjectEditor :project="current" @changed="onChanged" @removed="onRemoved" />
        </template>

        <template v-else-if="selectedSlot !== null">
          <h2 class="mb-1 font-display text-base font-bold">{{ selectedSlot + 1 }}-joy bo'sh</h2>
          <div class="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-line bg-white/60 p-1" role="radiogroup" aria-label="Loyiha turi">
            <button
              v-for="k in [['site', 'Sayt'], ['gallery', 'Ilova yoki bot']]" :key="k[0]" type="button" role="radio"
              :aria-checked="newKind === k[0]"
              class="h-9 rounded-lg text-sm font-semibold"
              :class="newKind === k[0] ? 'bg-accent text-accent-ink' : 'text-muted hover:bg-white'"
              @click="newKind = k[0]; addError = ''"
            >{{ k[1] }}</button>
          </div>
          <p class="mb-4 text-sm text-muted">
            {{ newKind === 'site'
              ? "Sayt manzilini kiriting: rasmi, nomi va tavsifi saytning o'zidan olinadi."
              : "Havolasi yo'q loyiha: nomini yozing, keyin 8 tagacha rasm yuklaysiz. Xonada rasmlar birin-ketin varaqlanadi." }}
          </p>
          <form class="grid gap-3" @submit.prevent="addSite">
            <label v-if="newKind === 'site'" class="field">
              <span>Sayt manzili</span>
              <input v-model="newUrl" class="input" placeholder="masalan, elms.tdmau.uz" inputmode="url" autocapitalize="none" required />
            </label>
            <label v-else class="field">
              <span>Loyiha nomi</span>
              <input v-model="newName" class="input" placeholder="masalan, Navbat boti" maxlength="60" required />
            </label>
            <p v-if="addError" class="text-sm font-semibold text-danger" role="alert">{{ addError }}</p>
            <button class="btn btn-primary" :disabled="adding">{{ adding ? 'Tekshirilmoqda…' : newKind === 'site' ? "Saytni qo'shish" : "Loyihani qo'shish" }}</button>
          </form>
          <div v-if="stored.length" class="mt-5 border-t border-line pt-4">
            <p class="mb-2 text-sm font-semibold text-muted">Yoki ombordan qo'ying</p>
            <ul class="grid gap-2">
              <li v-for="p in stored" :key="p._id" class="flex items-center justify-between gap-2">
                <span class="truncate">{{ p.name || p.url }}</span>
                <button class="btn h-9 shrink-0" @click="placeStored(p)">Shu joyga</button>
              </li>
            </ul>
          </div>
        </template>

        <div v-else class="grid gap-2 py-6 text-center">
          <p class="font-display text-base font-bold">Joyni tanlang</p>
          <p class="text-sm text-muted">Bo'sh joyga yangi sayt qo'shasiz, band joyda saytni tahrirlaysiz yoki boshqasiga almashtirasiz.</p>
        </div>
      </aside>
    </main>
  </div>
</template>
