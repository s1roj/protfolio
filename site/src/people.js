import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

// tezliklar m/s; animatsiyalarning tabiiy tezligi (oyoq sirpanmasligi uchun) konvertatsiyada Bip01 dan o'lchangan
export const WALK = 1.3, RUN = 3.4;
const CLIP_SPEED = { m: [1.01, 2.88], f: [1.21, 2.77] };
// backend/config/constants.js ROOM.LOOKS_PER_GENDER bilan bir xil
export const LOOKS_PER_GENDER = 4;
// tartib emotes-{m,f}.json dagi kliplar bilan bir xil; soni backend ROOM.EMOTES bilan bir xil
export const EMOTES = ['Salom', 'Xursand', "Zo'r", 'Kulish', 'Xafa', 'Jahl'];
const TAG_Y = 2.05;
// yorliq boshdan biroz yuqorida: qizlar va o'g'illar bo'yi har xil
const tagY = body => (body ? body.height + 0.24 : TAG_Y);

const cache = new Map();
function loadGltf(url) {
  if (!cache.has(url)) cache.set(url, new Promise(done => new GLTFLoader().load(url, done, undefined, () => done(null))));
  return cache.get(url);
}

export function randomLook(g, prev) {
  let v;
  do v = Math.floor(Math.random() * LOOKS_PER_GENDER);
  while (prev && prev.g === g && v === prev.v);
  return { g, v };
}

const emoteClips = {};
export function loadEmotes(g) {
  emoteClips[g] ??= fetch(`/models/emotes-${g}.json`).then(r => r.json()).then(a => a.map(j => THREE.AnimationClip.parse(j))).catch(() => null);
  return emoteClips[g];
}

export async function playEmote(body, i) {
  const clip = (await loadEmotes(body.g))?.[i];
  if (!clip) return;
  if (body.emote) body.emote.stop();
  body.emote = body.mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce, 1).play();
  body.emote.setEffectiveWeight(body.ew);
}

export async function makeBody(look) {
  const src = (await loadGltf(`/models/${look.g}${look.v + 1}.glb`)) || (await loadGltf('/models/m1.glb'));
  if (!src) return null;
  // klonda suyaklar hali hisoblanmagan, Box3 nolga yaqin chiqadi — bo'y asl sahnadan o'lchanadi
  if (src.height === undefined) { const box = new THREE.Box3().setFromObject(src.scene); src.height = box.max.y - box.min.y; }
  const model = cloneSkinned(src.scene);
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  if (src.height > 0.1 && (src.height < 1.4 || src.height > 2.1)) model.scale.multiplyScalar(1.75 / src.height);
  const height = src.height * model.scale.y;
  model.rotation.y = Math.PI;
  const mixer = new THREE.AnimationMixer(model), acts = {}, weights = { Idle: 1, Walk: 0, Run: 0 };
  for (const c of src.animations) acts[c.name] = mixer.clipAction(c);
  for (const k in weights) { acts[k].play(); acts[k].setEffectiveWeight(weights[k]); }
  return { model, mixer, acts, weights, height, clip: CLIP_SPEED[look.g], g: look.g, emote: null, ew: 0 };
}

export function animate(body, speed, dt) {
  const { acts, weights, clip } = body;
  const t1 = THREE.MathUtils.clamp(speed / WALK, 0, 1), t2 = THREE.MathUtils.clamp((speed - WALK) / (RUN - WALK), 0, 1);
  const target = { Idle: 1 - t1, Walk: t1 * (1 - t2), Run: t2 }, wk = 1 - Math.exp(-12 * dt);
  // emotsiya yurib ketganda yoki tugashiga oz qolganda sekin so'nadi; qolgan klipalar uning o'rnini to'ldiradi
  const e = body.emote;
  if (e) {
    const on = e.isRunning() && speed < 0.3 && e.time < e.getClip().duration - 0.35;
    body.ew += ((on ? 1 : 0) - body.ew) * (1 - Math.exp(-8 * dt));
    if (!on && body.ew < 0.02) { e.stop(); body.emote = null; body.ew = 0; } else e.setEffectiveWeight(body.ew);
  }
  for (const n in weights) { weights[n] += (target[n] - weights[n]) * wk; acts[n].setEffectiveWeight(weights[n] * (1 - body.ew)); }
  acts.Walk.timeScale = THREE.MathUtils.clamp(speed / clip[0], 0.6, 1.6);
  acts.Run.timeScale = THREE.MathUtils.clamp(speed / clip[1], 0.8, 1.4);
  body.mixer.update(dt);
}

function nameTag(name) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.font = '700 46px Manrope, sans-serif';
  const w = Math.min(500, g.measureText(name).width + 60);
  g.beginPath(); g.roundRect((512 - w) / 2, 24, w, 80, 40);
  g.fillStyle = 'rgba(251,246,238,.92)'; g.fill();
  g.lineWidth = 3; g.strokeStyle = 'rgba(120,92,58,.35)'; g.stroke();
  g.fillStyle = '#2f2720'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(name, 256, 66, 450);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false }));
  s.scale.set(1, 0.25, 1); s.position.y = TAG_Y; s.renderOrder = 3;
  return s;
}
function dropTag(s) { s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); }

// chatdagi gap gapirgan odamning boshi ustida: 3 qatorgacha, ism yorlig'idan yuqorida
function bubble(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const FONT = '600 36px Manrope, sans-serif', PAD = 24, LH = 46, MAX = 440;
  g.font = FONT;
  const lines = [];
  let cur = '';
  for (const ch of text.split(/(\s+)/).flatMap(w => (g.measureText(w).width > MAX ? [...w] : [w]))) {
    if (cur && g.measureText(cur + ch).width > MAX) { lines.push(cur.trim()); cur = ch.trimStart(); } else cur += ch;
  }
  if (cur.trim()) lines.push(cur.trim());
  if (lines.length > 3) { lines.length = 3; while (g.measureText(lines[2] + '…').width > MAX) lines[2] = lines[2].slice(0, -1); lines[2] += '…'; }
  const w = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + PAD * 2, h = lines.length * LH + PAD * 2 - 10, TAIL = 16;
  c.width = Math.max(w, 90); c.height = h + TAIL;
  g.font = FONT;
  g.fillStyle = 'rgba(255,252,246,.96)'; g.strokeStyle = 'rgba(120,92,58,.35)'; g.lineWidth = 3;
  g.beginPath(); g.roundRect(2, 2, c.width - 4, h - 4, 22); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(c.width / 2 - 13, h - 4); g.lineTo(c.width / 2, h + TAIL - 2); g.lineTo(c.width / 2 + 13, h - 4); g.fill();
  g.fillStyle = '#2f2720'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, c.width / 2, PAD - 5 + LH / 2 + i * LH));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false }));
  s.center.set(0.5, 0); s.scale.set(c.width / 640, c.height / 640, 1); s.renderOrder = 4;
  return s;
}

// Ko'p kishilik xona: serverga ulanadi, boshqalarni sahnada ko'rsatadi, o'z joylashuvini yuborib turadi
export function createRoom(scene, { onCount, onNote, onChat }) {
  const others = new Map();
  let ws = null, myId = null, joinMsg = null, retry = 0, stopped = false, lastSend = 0, lastKey = '';

  const count = () => onCount(myId ? others.size + 1 : 0);
  function setName(o, name) { if (o.tag) dropTag(o.tag); o.tag = nameTag(name); o.tag.position.y = tagY(o.body); o.group.add(o.tag); }
  async function setLook(o, look) {
    o.look = look;
    const body = await makeBody(look);
    if (others.get(o.id) !== o || o.look !== look) return;
    if (o.body) o.body.model.removeFromParent();
    o.body = body;
    if (body) o.group.add(body.model);
    o.tag.position.y = tagY(body);
    if (o.bubble) o.bubble.position.y = tagY(body) + 0.15;
  }
  function say(o, text) {
    if (o.bubble) dropTag(o.bubble);
    o.bubble = bubble(text); o.bubble.position.y = tagY(o.body) + 0.15; o.group.add(o.bubble);
    o.bubbleUntil = performance.now() + Math.min(9000, 4000 + text.length * 60);
  }
  function add(p) {
    remove(p.id);
    const group = new THREE.Group(); group.position.set(p.x, 0, p.z); group.rotation.y = p.r; scene.add(group);
    const o = { id: p.id, group, tag: null, body: null, look: null, tx: p.x, tz: p.z, tr: p.r, ts: p.s, speed: p.s };
    others.set(p.id, o);
    setName(o, p.name); setLook(o, p.look);
    count();
  }
  function remove(id) {
    const o = others.get(id);
    if (!o) return;
    dropTag(o.tag); if (o.bubble) dropTag(o.bubble); o.group.removeFromParent(); others.delete(id);
    count();
  }
  function handle(m) {
    if (m.t === 'welcome') { myId = m.id; retry = 0; for (const p of m.players) add(p); count(); }
    else if (m.t === 'join') add(m.p);
    else if (m.t === 'leave') remove(m.id);
    else if (m.t === 'update') {
      const o = others.get(m.p.id);
      if (!o) return;
      setName(o, m.p.name);
      if (o.look.g !== m.p.look.g || o.look.v !== m.p.look.v) setLook(o, m.p.look);
    } else if (m.t === 'state') {
      for (const [id, x, z, r, s] of m.s) { const o = others.get(id); if (o) Object.assign(o, { tx: x, tz: z, tr: r, ts: s }); }
    } else if (m.t === 'emote') {
      const o = others.get(m.id);
      if (o && o.body) playEmote(o.body, m.e);
    } else if (m.t === 'chat') {
      const o = others.get(m.id);
      if (o) say(o, m.text);
      onChat({ name: m.name, text: m.text, mine: m.id === myId });
    } else if (m.t === 'full') { stopped = true; onNote("Xonada joy qolmadi, boshqalar sizni ko'rmaydi"); }
    else if (m.t === 'error') onNote(m.message);
  }
  function open() {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => ws.send(JSON.stringify(joinMsg()));
    ws.onmessage = e => { try { handle(JSON.parse(e.data)); } catch (err) { /* buzuq xabar */ } };
    ws.onclose = () => {
      ws = null; myId = null; lastKey = '';
      for (const id of [...others.keys()]) remove(id);
      count();
      if (!stopped) setTimeout(open, Math.min(30000, 2000 * 2 ** retry++));
    };
  }

  return {
    join(getMsg) {
      joinMsg = getMsg;
      if (ws && ws.readyState === 1) ws.send(JSON.stringify(joinMsg()));
      else if (!ws && !stopped) open();
    },
    emote(e) { if (myId) ws.send(JSON.stringify({ t: 'emote', e })); },
    chat(text) {
      if (!myId) return false;
      ws.send(JSON.stringify({ t: 'chat', text }));
      return true;
    },
    // 10 marta/s, turgan joyida esa 2 soniyada bir marta
    send(now, x, z, r, s) {
      if (!myId || now - lastSend < 100) return;
      const msg = { t: 'move', x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(2), s: +s.toFixed(2) };
      const key = `${msg.x},${msg.z},${msg.r},${msg.s}`;
      if (key === lastKey && now - lastSend < 2000) return;
      ws.send(JSON.stringify(msg)); lastSend = now; lastKey = key;
    },
    update(dt) {
      const k = 1 - Math.exp(-10 * dt), now = performance.now();
      for (const o of others.values()) {
        if (o.bubble && now > o.bubbleUntil) { dropTag(o.bubble); o.bubble = null; }
        const p = o.group.position;
        if (Math.hypot(o.tx - p.x, o.tz - p.z) > 4) p.set(o.tx, 0, o.tz);
        else { p.x += (o.tx - p.x) * k; p.z += (o.tz - p.z) * k; }
        const d = o.tr - o.group.rotation.y;
        o.group.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * k;
        o.speed += (o.ts - o.speed) * k;
        if (o.body) animate(o.body, o.speed, dt);
      }
    },
  };
}
