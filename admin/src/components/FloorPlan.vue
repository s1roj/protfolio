<script setup>
import { computed } from 'vue';
import { W, D, CW, CT, SLOTS } from '@shared/slots.js';

const props = defineProps({ projects: { type: Array, required: true }, selected: { type: Number, default: null } });
const emit = defineEmits(['select']);

const PW = 2.8;
const bySlot = computed(() => Object.fromEntries(props.projects.filter((p) => p.slot !== null).map((p) => [p.slot, p])));

const marks = computed(() => SLOTS.map((s, i) => {
  const along = s.n[0] === 0 ? [1, 0] : [0, 1];
  const p = bySlot.value[i];
  return {
    i,
    p,
    x1: s.x - along[0] * PW / 2, y1: s.z - along[1] * PW / 2,
    x2: s.x + along[0] * PW / 2, y2: s.z + along[1] * PW / 2,
    cx: s.x + s.n[0] * 1.45, cy: s.z + s.n[1] * 1.45,
  };
}));

function label(m) {
  return m.p ? `${m.i + 1}-joy: ${m.p.name || m.p.url}` : `${m.i + 1}-joy: bo'sh`;
}
</script>

<template>
  <svg :viewBox="`${-W / 2 - 1} ${-D / 2 - 1} ${W + 2} ${D + 2}`" class="block h-auto w-full select-none" role="group" aria-label="Xona sxemasi, tepadan ko'rinish">
    <rect :x="-W / 2" :y="-D / 2" :width="W" :height="D" rx="0.15" fill="#e6d6bb" stroke="#b89a72" stroke-width="0.14" />
    <rect :x="-CW / 2" :y="-CT / 2" :width="CW" :height="CT" rx="0.1" fill="#d9c6a5" stroke="#b89a72" stroke-width="0.1" />
    <text x="0" y="0.25" text-anchor="middle" font-size="0.7" fill="#8a7458" font-family="Manrope" font-weight="600">o'rta devor</text>

    <g v-for="m in marks" :key="m.i">
      <line :x1="m.x1" :y1="m.y1" :x2="m.x2" :y2="m.y2" :stroke="m.p ? m.p.color : '#c9b493'" stroke-width="0.34" stroke-linecap="round" />
      <g
        class="cursor-pointer outline-none"
        role="button"
        tabindex="0"
        :aria-label="label(m)"
        :aria-pressed="selected === m.i"
        @click="emit('select', m.i)"
        @keydown.enter.prevent="emit('select', m.i)"
        @keydown.space.prevent="emit('select', m.i)"
      >
        <title>{{ label(m) }}</title>
        <circle :cx="m.cx" :cy="m.cy" r="1.25" fill="transparent" />
        <circle v-if="selected === m.i" :cx="m.cx" :cy="m.cy" r="1.08" fill="none" stroke="#e2a955" stroke-width="0.22" />
        <circle
          :cx="m.cx" :cy="m.cy" r="0.82"
          :fill="m.p ? m.p.color : '#fbf6ee'"
          :stroke="m.p ? 'none' : '#a88d68'"
          stroke-width="0.07"
          :stroke-dasharray="m.p ? null : '0.22 0.16'"
        />
        <circle v-if="m.p && m.p.status === 'processing'" :cx="m.cx" :cy="m.cy" r="0.82" fill="none" stroke="#fff" stroke-width="0.12" stroke-dasharray="1 4.2" class="spin" />
        <text :x="m.cx" :y="m.cy + 0.3" text-anchor="middle" font-size="0.82" font-family="Manrope" font-weight="700" :fill="m.p ? '#fff' : '#8a7458'">{{ m.i + 1 }}</text>
        <circle v-if="m.p && (m.p.hidden || m.p.status === 'error')" :cx="m.cx + 0.62" :cy="m.cy - 0.62" r="0.28" :fill="m.p.status === 'error' ? '#a3402f' : '#6e6256'" stroke="#fbf6ee" stroke-width="0.08" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.spin { transform-box: fill-box; transform-origin: center; animation: spin 1.2s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
g[role='button']:focus-visible circle:nth-of-type(1) { stroke: #b5772a; stroke-width: 0.12; }
</style>
