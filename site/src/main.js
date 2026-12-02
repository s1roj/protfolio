import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { W, D, H, CW, CH, CT, SLOTS } from '@shared/slots.js';
import { WALK, RUN, EMOTES, makeBody, animate, playEmote, loadEmotes, randomLook, createRoom } from './people.js';

const PW = 2.8, PH = 1.75, PY = 2.05;
const BASE_FOV = 60, CAM_DIST = 3, VIEW_MAX_D = 6;
const GLOW = '#ffc46b';
const coarse = matchMedia('(pointer:coarse)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);

const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#efe6d8');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.05, 120);
const walkFov = () => camera.aspect < 1 ? 78 : BASE_FOV;
const UP = new THREE.Vector3(0, 1, 0);
const ANISO = renderer.capabilities.getMaxAnisotropy();

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  return t;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function noise(g, w, h, n, a, seed) {
  let s = seed;
  for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; const x = s % w; s = s * 16807 % 2147483647; const y = s % h; g.fillStyle = `rgba(${s % 2 ? '255,255,255' : '80,55,30'},${a})`; g.fillRect(x, y, 2, 2); }
}

const plasterTex = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#d9c6a5'; g.fillRect(0, 0, w, h); noise(g, w, h, 26000, .035, 7);
  g.fillStyle = 'rgba(110,82,48,.22)'; g.fillRect(0, 0, 2, h);
  g.fillStyle = 'rgba(255,248,236,.35)'; g.fillRect(2, 0, 1, h);
});
plasterTex.wrapS = plasterTex.wrapT = THREE.RepeatWrapping;
function plaster(rx, ry, tint) { const t = plasterTex.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, color: tint || '#ffffff', roughness: .88, metalness: 0 }); }

const woodTex = tex(1024, 1024, (g, w, h) => {
  const rows = 8, ph = h / rows; let s = 11;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 397) % 600);
    while (x < w) {
      s = s * 16807 % 2147483647; const len = 520 + s % 380, tone = s % 18;
      g.fillStyle = `rgb(${201 - tone},${165 - tone},${122 - tone})`; g.fillRect(x, r * ph, len, ph);
      for (let k = 0; k < 7; k++) { s = s * 16807 % 2147483647; g.fillStyle = `rgba(120,80,40,${.05 + (s % 5) / 100})`; g.fillRect(x, r * ph + (s % ph), len, 1 + s % 2); }
      g.fillStyle = 'rgba(90,60,30,.35)'; g.fillRect(x, r * ph, 2, ph);
      x += len;
    }
    g.fillStyle = 'rgba(90,60,30,.3)'; g.fillRect(0, r * ph, w, 2);
  }
});
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(W / 4, D / 1.6);

const colliders = [];
function plane(w, h, mat, pos, rot) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos); m.rotation.set(...rot); m.receiveShadow = true; scene.add(m); colliders.push(m); return m;
}
plane(W, H, plaster(W / 2.25, H / 2.25), [0, H / 2, -D / 2], [0, 0, 0]);
plane(W, H, plaster(W / 2.25, H / 2.25), [0, H / 2, D / 2], [0, Math.PI, 0]);
plane(D, H, plaster(D / 2.25, H / 2.25), [-W / 2, H / 2, 0], [0, Math.PI / 2, 0]);
plane(D, H, plaster(D / 2.25, H / 2.25), [W / 2, H / 2, 0], [0, -Math.PI / 2, 0]);
plane(W, D, new THREE.MeshStandardMaterial({ map: woodTex, roughness: .42, metalness: 0 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
plane(W, D, new THREE.MeshStandardMaterial({ color: '#f3ece1', roughness: .95 }), [0, H, 0], [Math.PI / 2, 0, 0]);

const midWall = new THREE.Mesh(new THREE.BoxGeometry(CW, CH, CT), plaster(CW / 2.25, CH / 2.25, '#e8d9c0'));
midWall.position.set(0, CH / 2, 0); midWall.castShadow = midWall.receiveShadow = true;
scene.add(midWall); colliders.push(midWall);

const led = new THREE.MeshBasicMaterial({ color: '#ffd793', toneMapped: false });
const trim = new THREE.MeshStandardMaterial({ color: '#b89a72', roughness: .5, metalness: .3 });
function bar(sx, sy, sz, x, y, z, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); scene.add(b); return b; }
bar(CW + 0.02, 0.06, CT + 0.02, 0, CH + 0.03, 0, trim);
for (const z of [-CT / 2 + 0.12, CT / 2 - 0.12]) bar(CW - 0.2, 0.02, 0.05, 0, CH + 0.065, z, led);
for (const x of [-CW / 2 + 0.12, CW / 2 - 0.12]) bar(0.05, 0.02, CT - 0.2, x, CH + 0.065, 0, led);
for (const [sx, sz, x, z] of [[W, .1, 0, -D / 2 + .05], [W, .1, 0, D / 2 - .05], [.1, D, -W / 2 + .05, 0], [.1, D, W / 2 - .05, 0]]) {
  bar(sx, 0.12, sz, x, 0.06, z, trim);
  const ox = sx === W ? 0 : Math.sign(-x) * .06, oz = sz === D ? 0 : Math.sign(-z) * .06;
  const lx = sx === W ? W : .02, lz = sz === D ? D : .02;
  bar(lx, 0.02, lz, x + ox, 0.13, z + oz, led);
  bar(lx, 0.03, lz, x + ox, H - 0.25, z + oz, led);
}
for (const z of [-4.5, 4.5]) bar(W - 3, 0.04, 0.14, 0, H - 0.02, z, led);

scene.add(new THREE.HemisphereLight('#fff3df', '#b8986e', 1.5));
const sun = new THREE.DirectionalLight('#ffe4b8', 1.6);
sun.position.set(6, 14, 5); sun.castShadow = true;
sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 11, bottom: -11, near: 1, far: 40 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun);
for (const x of [-9, 0, 9]) for (const z of [-4.5, 4.5]) { const l = new THREE.PointLight('#ffd294', 6, 10, 1.7); l.position.set(x, H - 0.35, z); scene.add(l); }

const haloTex = tex(512, 352, (g, w, h) => { g.shadowColor = '#fff'; g.shadowBlur = 70; g.fillStyle = '#fff'; rr(g, 80, 80, w - 160, h - 160, 10); g.fill(); g.fill(); });
const posters = [];

function placeholderTex(p) {
  return tex(1024, 640, (g, w, h) => {
    g.fillStyle = '#fbf7f0'; g.fillRect(0, 0, w, h);
    g.fillStyle = p.color; g.fillRect(0, 0, w, 14);
    g.fillStyle = '#2b241d'; g.font = '700 64px Unbounded'; g.fillText(p.name, 56, h / 2);
  });
}
// skrinshot plakatni to'ldiradi: ortiqchasi yon tomondan yoki pastdan kesiladi (sayt boshi ko'rinib qoladi)
function coverFit(t) {
  const ia = t.image.width / t.image.height, pa = PW / PH;
  if (ia > pa) { t.repeat.set(pa / ia, 1); t.offset.set((1 - pa / ia) / 2, 0); }
  else { t.repeat.set(1, ia / pa); t.offset.set(0, 1 - ia / pa); }
}
function loadImg(src) {
  return new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
}
// telefon skrinshotlari tik: plakatda 3 tagachasi yonma-yon turadi; yotiq rasm bo'lsa oddiy cover
async function galleryTex(p) {
  const imgs = (await Promise.all((p.images || []).slice(0, 3).map(loadImg))).filter(Boolean);
  const tall = imgs.filter(i => i.height > i.width * 1.05);
  if (!tall.length || tall[0] !== imgs[0]) return null;
  return tex(2048, 1280, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#fbf7f0'); bg.addColorStop(1, '#efe3cf');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = p.color; g.fillRect(0, 0, w, 16);
    let ih = h - 200, gap = 80;
    const ws = tall.map(i => ih * i.width / i.height);
    let total = ws.reduce((a, b) => a + b, 0) + gap * (tall.length - 1);
    const k = Math.min(1, (w - 200) / total);
    ih *= k; gap *= k; total *= k;
    let x = (w - total) / 2;
    const y = (h - ih) / 2 + 8;
    tall.forEach((img, n) => {
      const iw = ws[n] * k, r = iw * 0.07;
      g.save(); g.shadowColor = 'rgba(70,48,20,.28)'; g.shadowBlur = 50; g.shadowOffsetY = 18;
      g.fillStyle = '#fff'; rr(g, x, y, iw, ih, r); g.fill(); g.restore();
      g.save(); rr(g, x, y, iw, ih, r); g.clip(); g.drawImage(img, x, y, iw, ih); g.restore();
      x += iw + gap;
    });
  });
}
function labelTex(p) {
  return tex(2048, 320, (g) => {
    g.scale(2, 2);
    g.fillStyle = '#2f2720'; g.font = '700 52px Unbounded'; g.fillText(p.name, 8, 64);
    g.fillStyle = '#6e5a44'; g.font = '600 34px Manrope'; g.fillText(p.subtitle, 10, 124);
  });
}
function addPoster(p, s) {
  const n = new THREE.Vector3(s.n[0], 0, s.n[1]);
  const g = new THREE.Group(); g.position.set(s.x, PY, s.z); g.rotation.y = Math.atan2(n.x, n.z); scene.add(g);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.4545, PH * 1.833),
    new THREE.MeshBasicMaterial({ map: haloTex, color: GLOW, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.position.z = 0.012; g.add(halo);
  const side = new THREE.MeshStandardMaterial({ color: '#3a3029', roughness: .35, metalness: .6 });
  const front = new THREE.MeshBasicMaterial({ map: placeholderTex(p), toneMapped: false });
  const setMap = t => { front.map.dispose(); front.map = t; front.needsUpdate = true; };
  const loadShot = () => new THREE.TextureLoader().load(p.screenshot, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; coverFit(t); setMap(t);
  });
  if (p.kind === 'gallery') galleryTex(p).then(t => t ? setMap(t) : loadShot());
  else loadShot();
  const box = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, 0.06), [side, side, side, side, front, side]);
  box.position.z = 0.08; box.castShadow = true; g.add(box);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.3125), new THREE.MeshBasicMaterial({ map: labelTex(p), transparent: true }));
  lab.position.set(-PW / 2 + 1, -PH / 2 - 0.36, 0.01); g.add(lab);
  const light = new THREE.PointLight(GLOW, 3.5, 4, 2); light.position.set(0, -0.2, 0.7); g.add(light);
  posters.push({ p, box, halo, n, center: g.position.clone().addScaledVector(n, 0.11) });
}

const avatar = new THREE.Group(); scene.add(avatar);
const stand = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.2, 6, 16), new THREE.MeshStandardMaterial({ color: '#f6efe4', roughness: .4 }));
stand.position.y = 0.84; stand.castShadow = true; avatar.add(stand);
let body = null, lookReq = 0;
const me = { name: '', look: null };
// tez-tez bosilganda eski model kechikib kelib yangisining ustiga tushmasligi uchun lookReq
async function setMyLook(look) {
  me.look = look;
  const req = ++lookReq, b = await makeBody(look);
  if (req !== lookReq) return;
  if (body) body.model.removeFromParent();
  body = b;
  if (b) { avatar.add(b.model); stand.visible = false; }
}
// o'z ismi boshining tepasida emas (o'ziga xalaqit beradi), ekranning o'ng tepasida; boshqalar uni bosh tepasida ko'radi
function setMyName(name) {
  me.name = name; $('mename').textContent = name;
}

// bir vaqtda kirganlar bir-birining ustida turmasin
const player = { x: -10 + (Math.random() - 0.5) * 3, z: 6 + (Math.random() - 0.5) * 2, vx: 0, vz: 0, rot: -1.03, speed: 0 };
let yaw = -1.03, pitch = 0.16, fp = false;
let state = 'intro', near = null, current = null, saved = null, tw = null;
const keys = {}, joy = { x: 0, y: 0, run: false };
const camRay = new THREE.Raycaster(), tapRay = new THREE.Raycaster();
const _f = new THREE.Vector3(), _t = new THREE.Vector3(), _o = new THREE.Vector3(), _v = new THREE.Vector3();

function look(dx, dy, s) {
  yaw -= dx * s;
  pitch = THREE.MathUtils.clamp(pitch + dy * s, fp ? -1.2 : -0.45, fp ? 1.2 : 0.8);
}
function updatePlayer(dt) {
  let ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
  let iz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  if (keys.ArrowLeft) yaw += 2.2 * dt;
  if (keys.ArrowRight) yaw -= 2.2 * dt;
  const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  const run = keys.ShiftLeft || keys.ShiftRight || joy.run;
  const sp = run ? RUN : WALK, sy = Math.sin(yaw), cy = Math.cos(yaw);
  const tx = (-sy * iz + cy * ix) * sp, tz = (-cy * iz - sy * ix) * sp;
  const k = 1 - Math.exp(-(l > 0.05 ? 6 : 9) * dt);
  player.vx += (tx - player.vx) * k; player.vz += (tz - player.vz) * k;
  player.x += player.vx * dt; player.z += player.vz * dt;
  const R = 0.35;
  player.x = THREE.MathUtils.clamp(player.x, -W / 2 + R, W / 2 - R);
  player.z = THREE.MathUtils.clamp(player.z, -D / 2 + R, D / 2 - R);
  const hx = CW / 2 + R, hz = CT / 2 + R;
  if (Math.abs(player.x) < hx && Math.abs(player.z) < hz) {
    if (hx - Math.abs(player.x) < hz - Math.abs(player.z)) player.x = Math.sign(player.x || 1) * hx;
    else player.z = Math.sign(player.z || 1) * hz;
  }
  const speed = Math.hypot(player.vx, player.vz);
  if (speed > 0.2) {
    const target = Math.atan2(-player.vx, -player.vz);
    let d = target - player.rot; d = Math.atan2(Math.sin(d), Math.cos(d));
    player.rot += d * Math.min(1, 9 * dt);
  }
  player.speed = speed;
  avatar.position.set(player.x, 0, player.z);
  avatar.rotation.y = player.rot;
  if (body) animate(body, speed, dt);
}
const wideIntro = () => innerWidth >= 900 && innerWidth > innerHeight;
function updateCamera() {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
  _f.set(-sy * cp, -sp, -cy * cp);
  if (fp) {
    avatar.visible = false;
    camera.position.set(player.x - sy * 0.15, 1.66, player.z - cy * 0.15);
    camera.lookAt(camera.position.x + _f.x, 1.66 + _f.y, camera.position.z + _f.z);
    return;
  }
  const side = state === 'intro' && wideIntro() ? -1.15 : 0.38;
  _t.set(player.x, state === 'intro' ? 1.4 : 1.55, player.z);
  _o.copy(_f).multiplyScalar(state === 'intro' ? -2.6 : -CAM_DIST).add(_v.set(cy * side, 0.05, -sy * side));
  let len = _o.length(); _o.divideScalar(len);
  camRay.set(_t, _o); camRay.far = len;
  const hit = camRay.intersectObjects(colliders, false)[0];
  if (hit) len = Math.max(0.3, hit.distance - 0.25);
  camera.position.copy(_t).addScaledVector(_o, len);
  avatar.visible = len > 0.7;
  camera.lookAt(camera.position.x + _f.x, camera.position.y + _f.y, camera.position.z + _f.z);
}
function findNear() {
  let best = null, bd = 1e9;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  for (const q of posters) {
    const dx = player.x - q.center.x, dz = player.z - q.center.z;
    if (dx * q.n.x + dz * q.n.z < 0.2) continue;
    const dist = Math.hypot(dx, dz);
    if (dist > 3.2 || -(fx * q.n.x + fz * q.n.z) < 0.35) continue;
    if (dist < bd) { bd = dist; best = q; }
  }
  return best;
}
function setNear(q) {
  if (q === near) return;
  if (near) near.halo.material.opacity = .55;
  near = q;
  if (q) q.halo.material.opacity = .85;
  showControls();
}

function viewTarget(q) {
  const a = camera.aspect, f = a < 1 ? 0.88 : 0.8;
  const need = t => Math.max(PH / (2 * t * f), PW / (2 * t * a * f));
  let fov = BASE_FOV, d = need(Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  if (d > VIEW_MAX_D) {
    const t = Math.max(PH / (2 * VIEW_MAX_D * f), PW / (2 * VIEW_MAX_D * a * f));
    fov = Math.min(100, THREE.MathUtils.radToDeg(2 * Math.atan(t)));
    d = need(Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  }
  const pos = q.center.clone().addScaledVector(q.n, d);
  const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, q.center, UP));
  return { pos, quat, fov };
}
function applyCam(c) { camera.position.copy(c.pos); camera.quaternion.copy(c.quat); camera.fov = c.fov; camera.updateProjectionMatrix(); }
function tween(a, b, ms, done) {
  if (reduce || ms === 0) { applyCam(b); done(); return; }
  tw = { a, b, ms, t0: performance.now(), done };
}
function stepTween(now) {
  const k = Math.min(1, (now - tw.t0) / tw.ms), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  camera.position.lerpVectors(tw.a.pos, tw.b.pos, e);
  camera.quaternion.slerpQuaternions(tw.a.quat, tw.b.quat, e);
  camera.fov = tw.a.fov + (tw.b.fov - tw.a.fov) * e; camera.updateProjectionMatrix();
  if (k >= 1) { const d = tw.done; tw = null; d(); }
}
function openView(q) {
  if (state !== 'walk' || !q) return;
  state = 'anim'; current = q; setNear(null);
  player.vx = player.vz = 0;
  if (document.pointerLockElement) document.exitPointerLock();
  avatar.visible = false; showControls();
  saved = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
  tween(saved, viewTarget(q), 900, () => { state = 'view'; showViewer(); });
}
function closeView() {
  if (state !== 'view') return;
  galGo = null;
  state = 'anim'; const v = $('viewer'); v.classList.remove('on'); v.hidden = true;
  $('vbar').hidden = true; $('vbody').replaceChildren();
  const from = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
  tween(from, saved, 700, () => { camera.fov = walkFov(); camera.updateProjectionMatrix(); state = 'walk'; current = null; showControls(); canvas.focus(); });
}
function placeViewer() {
  renderer.render(scene, camera);
  const r = canvas.getBoundingClientRect();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const v = current.box.localToWorld(_v.set(sx * PW / 2, sy * PH / 2, 0.03)).project(camera);
    const x = (v.x + 1) / 2 * r.width, y = (1 - v.y) / 2 * r.height;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  Object.assign($('viewer').style, { left: x0 + 'px', top: y0 + 'px', width: (x1 - x0) + 'px', height: (y1 - y0) + 'px' });
}
let galGo = null;
function showGallery(p, body) {
  body.innerHTML = '<div id="gal"><div class="stage"><div class="track" tabindex="0" aria-label="Loyiha rasmlari"></div>'
    + '<button class="nav prev" aria-label="Oldingi rasm">&#8249;</button><button class="nav next" aria-label="Keyingi rasm">&#8250;</button>'
    + '<div class="dots"></div><span class="count"></span></div><div class="info"><h2></h2><p></p></div></div>';
  const track = body.querySelector('.track'), dots = body.querySelector('.dots'), count = body.querySelector('.count');
  for (const src of p.images) {
    const s = document.createElement('div'); s.className = 'slide';
    const bg = new Image(); bg.className = 'bg'; bg.src = src; bg.alt = ''; bg.setAttribute('aria-hidden', 'true');
    const fg = new Image(); fg.className = 'fg'; fg.src = src; fg.alt = p.name; fg.draggable = false;
    s.append(bg, fg); track.append(s);
    dots.append(document.createElement('i'));
  }
  body.querySelector('h2').textContent = p.name;
  body.querySelector('p').textContent = p.about || p.subtitle;
  const n = p.images.length;
  let idx = 0;
  const mark = () => {
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === idx));
    count.textContent = `${idx + 1} / ${n}`;
    body.querySelector('.prev').disabled = idx === 0;
    body.querySelector('.next').disabled = idx === n - 1;
  };
  galGo = (i, instant) => {
    idx = THREE.MathUtils.clamp(i, 0, n - 1); mark();
    track.scrollTo({ left: idx * track.clientWidth, behavior: instant || reduce ? 'instant' : 'smooth' });
  };
  galGo.step = d => galGo(idx + d);
  galGo.again = () => galGo(idx, true);
  track.addEventListener('scroll', () => {
    const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    if (i !== idx) { idx = i; mark(); }
  }, { passive: true });
  body.querySelector('.prev').addEventListener('click', () => galGo.step(-1));
  body.querySelector('.next').addEventListener('click', () => galGo.step(1));
  dots.hidden = count.hidden = n < 2;
  mark();
}
function showViewer() {
  const v = $('viewer'), p = current.p, body = $('vbody');
  $('vshot').style.backgroundImage = `url("${p.screenshot}")`;
  body.replaceChildren();
  if (p.kind === 'gallery') {
    showGallery(p, body);
  } else if (p.embeddable !== false) {
    const f = document.createElement('iframe');
    // allow-top-navigation yo'q: ichidagi sayt portfolio sahifasini boshqa joyga olib ketolmaydi
    f.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads';
    f.allow = 'fullscreen; clipboard-write';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.title = p.name;
    f.src = p.url;
    body.append(f);
  } else {
    body.innerHTML = '<div id="vcard"><h2></h2><p></p><ul></ul><a class="open" target="_blank" rel="noopener">Saytni yangi oynada ochish</a></div>';
    body.querySelector('h2').textContent = p.name;
    body.querySelector('p').textContent = p.about || p.subtitle;
    body.querySelector('ul').append(...(p.features || []).map(t => Object.assign(document.createElement('li'), { textContent: t })));
    body.querySelector('a').href = p.url;
  }
  $('vopen').href = p.url;
  $('vopen').textContent = p.kind === 'gallery' ? 'Havolani ochish' : 'Yangi oynada';
  $('vopen').hidden = p.kind === 'gallery' ? !p.url : p.embeddable === false;
  v.hidden = false; placeViewer();
  requestAnimationFrame(() => v.classList.add('on'));
  $('vbar').hidden = false;
}
function showControls() {
  const walk = state === 'walk';
  $('keys').hidden = coarse || !walk;
  $('joy').hidden = $('cam').hidden = !coarse || !walk;
  $('act').hidden = !coarse || !walk;
  $('act').disabled = !near;
  $('turn').hidden = !(coarse && state !== 'intro' && innerHeight > innerWidth);
  $('brand').hidden = $('help').hidden = state === 'view' || state === 'anim';
  $('me').hidden = !walk || !me.name;
  $('emo').hidden = $('talk').hidden = !coarse || !walk;
  $('chat').hidden = !walk;
  if (!walk) { closeWheel(); closeChat(); }
  const pr = $('prompt');
  pr.hidden = !walk || !near;
  if (near) pr.innerHTML = `${coarse ? '' : '<kbd>E</kbd>'}<span>${near.p.name} saytiga kirish</span>`;
  $('cam').textContent = fp ? 'FPP' : 'TPP';
}
function toggleCam() { fp = !fp; pitch = THREE.MathUtils.clamp(pitch, -0.45, 0.8); showControls(); }
function tryLock() { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }

addEventListener('keydown', e => {
  if (e.target === chatIn) return;
  if (state === 'view') {
    if (e.code === 'Escape') closeView();
    if (galGo && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) galGo.step(e.code === 'ArrowLeft' ? -1 : 1);
    return;
  }
  if (state !== 'walk') return;
  if (!e.ctrlKey && !e.metaKey && !e.altKey) {
    if (e.code === 'KeyT') { e.preventDefault(); openChat(); return; }
    if (e.code === 'KeyR') { if (!e.repeat) { if ($('wheel').hidden) openWheel(); else { closeWheel(); tryLock(); } } return; }
    const d = /^(Digit|Numpad)([1-6])$/.exec(e.code);
    if (d) { if (!e.repeat) { const was = !$('wheel').hidden; doEmote(+d[2] - 1); if (was) tryLock(); } return; }
  }
  if (e.code === 'Escape') closeWheel();
  keys[e.code] = true;
  if (e.code === 'KeyE') openView(near);
  if (e.code === 'KeyV') toggleCam();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

let dragId = null, lastX = 0, lastY = 0, downX = 0, downY = 0, downT = 0, wasLocked = false, joyId = null, joyOX = 0, joyOY = 0;
const joyEl = $('joy'), knob = $('knob');
function resetJoy() { joyEl.style.left = joyEl.style.top = joyEl.style.bottom = ''; knob.style.transform = ''; joy.x = joy.y = 0; setRun(false); }
function setRun(on) { joy.run = on; joyEl.classList.toggle('run', on); $('sprint').hidden = !on; }
canvas.addEventListener('pointerdown', e => {
  if (state !== 'walk') return;
  if (e.pointerType === 'touch' && joyId === null && e.clientX < innerWidth * 0.42) {
    joyId = e.pointerId; joyOX = e.clientX; joyOY = e.clientY;
    Object.assign(joyEl.style, { left: (joyOX - 60) + 'px', top: (joyOY - 60) + 'px', bottom: 'auto' });
    return;
  }
  if (dragId !== null) return;
  dragId = e.pointerId; lastX = downX = e.clientX; lastY = downY = e.clientY; downT = performance.now();
  wasLocked = document.pointerLockElement === canvas;
  if (e.pointerType === 'mouse' && !wasLocked) tryLock();
});
addEventListener('pointermove', e => {
  if (e.pointerId === joyId) {
    const dx = e.clientX - joyOX, dy = e.clientY - joyOY, R = 56, l = Math.hypot(dx, dy), k = l > R ? R / l : 1;
    joy.x = dx * k / R; joy.y = dy * k / R;
    // PUBG kabi: barmoqni doiradan tashqariga, oldinga cho'zsa yuguradi
    if (dy < -R * 1.35 !== joy.run) setRun(dy < -R * 1.35);
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    return;
  }
  if (e.pointerId === dragId && document.pointerLockElement !== canvas && state === 'walk') {
    look(e.clientX - lastX, e.clientY - lastY, e.pointerType === 'touch' ? 0.006 : 0.004);
    lastX = e.clientX; lastY = e.clientY;
  }
});
document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas && state === 'walk') look(e.movementX, e.movementY, 0.0022); });
function endPointer(e) {
  if (e.pointerId === joyId) { joyId = null; resetJoy(); }
  if (e.pointerId !== dragId) return;
  dragId = null;
  const tap = Math.hypot(e.clientX - downX, e.clientY - downY) < 8 && performance.now() - downT < 300;
  if (tap && state === 'walk' && (e.pointerType !== 'mouse' || wasLocked)) tapAt(e.clientX, e.clientY, wasLocked);
}
addEventListener('pointerup', endPointer);
addEventListener('pointercancel', endPointer);
function tapAt(x, y, center) {
  const ndc = center ? new THREE.Vector2(0, 0) : new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  tapRay.setFromCamera(ndc, camera);
  const hit = tapRay.intersectObjects(posters.map(q => q.box).concat(colliders), false)[0];
  const q = hit && hit.distance < 9 && posters.find(q => q.box === hit.object);
  if (q) openView(q);
}
$('act').addEventListener('click', () => openView(near));

// --- emotsiyalar: R yoki o'ngdagi tugma aylanani ochadi, 1-6 darhol bajaradi ---
const EMOTE_ICONS = [
  '<path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>',
  '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
  '<circle cx="12" cy="12" r="10"/><path d="M18 13a6 6 0 0 1-12 0Z"/><path d="M9 9h.01M15 9h.01"/>',
  '<circle cx="12" cy="12" r="10"/><path d="M16 16s-1.5-2-4-2-4 2-4 2"/><path d="M9 9h.01M15 9h.01"/>',
  '<circle cx="12" cy="12" r="10"/><path d="M16 16s-1.5-2-4-2-4 2-4 2"/><path d="M7.5 8 10 9M14 9l2.5-1"/><path d="M9 10.5h.01M15 10.5h.01"/>',
];
const ring = $('wheel').querySelector('.ring');
ring.innerHTML = EMOTES.map((label, i) => {
  const a = i / EMOTES.length * Math.PI * 2;
  return `<button type="button" class="glass" role="menuitem" data-e="${i}" style="left:${50 + 34 * Math.sin(a)}%;top:${50 - 34 * Math.cos(a)}%"><kbd>${i + 1}</kbd><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EMOTE_ICONS[i]}</svg><span>${label}</span></button>`;
}).join('') + '<span class="mid">Emotsiya</span>';
let lastEmote = 0;
function doEmote(i) {
  closeWheel();
  const now = performance.now();
  if (!body || player.speed > 0.3 || now - lastEmote < 500) return;
  lastEmote = now;
  playEmote(body, i);
  room.emote(i);
}
function openWheel() { closeChat(); $('wheel').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); }
function closeWheel() { $('wheel').hidden = true; }
ring.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { doEmote(+b.dataset.e); if (!coarse) tryLock(); } });
$('wheel').addEventListener('click', e => { if (e.target === $('wheel') || e.target === ring) { closeWheel(); if (!coarse) tryLock(); } });
$('emo').addEventListener('click', () => ($('wheel').hidden ? openWheel() : closeWheel()));

// --- chat: T yoki o'ngdagi tugma ochadi, Enter yuboradi, Esc yopadi ---
const chatIn = $('chatin');
function openChat() {
  closeWheel();
  for (const k in keys) keys[k] = false;
  if (document.pointerLockElement) document.exitPointerLock();
  $('chat').classList.add('typing'); $('chatform').hidden = false; chatIn.focus();
}
function closeChat(relock) {
  if ($('chatform').hidden) return;
  $('chat').classList.remove('typing'); $('chatform').hidden = true; chatIn.blur();
  if (relock && !coarse) { tryLock(); canvas.focus(); }
}
$('chatform').addEventListener('submit', e => {
  e.preventDefault();
  const text = chatIn.value.replace(/\s+/g, ' ').trim();
  if (text && !room.chat(text)) showNote('Chat hozir ishlamayapti, biroz kuting');
  chatIn.value = '';
  closeChat(true);
});
chatIn.addEventListener('keydown', e => { if (e.code === 'Escape') { e.preventDefault(); closeChat(true); } });
$('talk').addEventListener('click', () => ($('chatform').hidden ? openChat() : closeChat()));
function addChat({ name, text, mine }) {
  const li = document.createElement('li'), b = document.createElement('b');
  b.textContent = name;
  li.append(b, text);
  if (mine) li.className = 'mine';
  const log = $('chatlog');
  log.append(li);
  while (log.children.length > 30) log.firstChild.remove();
  setTimeout(() => li.classList.add('old'), 12000);
}
$('cam').addEventListener('click', toggleCam);
$('close').addEventListener('click', closeView);
$('help').addEventListener('click', () => { if (document.pointerLockElement) document.exitPointerLock(); state = 'intro'; $('intro').hidden = false; $('start').textContent = 'Davom etish'; showControls(); });

// --- kim kirdi: ism, o'g'il/qiz, tasodifiy qiyofa ---
const store = {
  get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* maxfiy oyna */ } },
};
const nameInput = $('name');
nameInput.value = store.get('portfolio_name');
function pickGender(g) {
  for (const b of document.querySelectorAll('#sex button')) b.setAttribute('aria-checked', String(b.dataset.g === g));
  if (!me.look || me.look.g !== g) setMyLook(randomLook(g));
}
document.querySelectorAll('#sex button').forEach(b => b.addEventListener('click', () => pickGender(b.dataset.g)));
$('reroll').addEventListener('click', () => setMyLook(randomLook(me.look.g, me.look)));
nameInput.addEventListener('input', () => nameInput.setCustomValidity(''));

let onNoteTimer = 0;
function showNote(t) { const n = $('note'); n.textContent = t; n.hidden = false; clearTimeout(onNoteTimer); onNoteTimer = setTimeout(() => { n.hidden = true; }, 5000); }
const room = createRoom(scene, {
  onCount: n => { $('online').textContent = n > 1 ? `${n} kishi` : ''; $('online').hidden = n < 2; },
  onNote: showNote,
  onChat: addChat,
});

$('who').addEventListener('submit', e => {
  e.preventDefault();
  const name = nameInput.value.replace(/\s+/g, ' ').trim();
  if (name.length < 2) { nameInput.setCustomValidity('Ismingizni yozing (kamida 2 harf)'); nameInput.reportValidity(); return; }
  nameInput.value = name;
  store.set('portfolio_name', name); store.set('portfolio_g', me.look.g);
  if (name !== me.name) setMyName(name);
  room.join(() => ({ t: 'join', name: me.name, look: me.look, pos: { x: player.x, z: player.z } }));
  loadEmotes(me.look.g);
  $('intro').hidden = true; state = 'walk'; if (coarse) gameMode(); else tryLock(); canvas.focus(); showControls();
});
function gameMode() {
  const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!fs || document.fullscreenElement) return lockLandscape();
  try { const r = fs.call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(lockLandscape, () => {}); } catch (e) {}
}
function lockLandscape() { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }

$('howto').innerHTML = (coarse
  ? [['Chap doira', "yurish; oldinga, doiradan tashqariga cho'zsangiz yuguradi"], ["O'ng tomon", 'surib atrofga qarash'], ['Kirish', "rasm yonida bosing yoki rasmning o'ziga teging"], ['TPP / FPP', "kamera: orqadan yoki ko'zdan"], ["O'ngdagi tugmalar", 'emotsiya va chat']]
  : [['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', 'yurish, Shift bilan yugurish'], ['Sichqoncha', 'atrofga qarash'], ['<kbd>E</kbd>', 'yaqindagi saytga kirish'], ['<kbd>V</kbd>', "kamera: orqadan yoki ko'zdan"], ['<kbd>R</kbd>', 'emotsiya, yoki <kbd>1</kbd>–<kbd>6</kbd>'], ['<kbd>T</kbd>', 'chatga yozish'], ['<kbd>Esc</kbd>', 'saytdan xonaga qaytish']]
).map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`).join('');
$('esc').hidden = coarse;

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  if (coarse) { $('turn').hidden = !(state !== 'intro' && innerHeight > innerWidth); if (!$('turn').hidden) { joyId = dragId = null; resetJoy(); } }
  camera.aspect = innerWidth / innerHeight;
  if (state === 'view' && current) { applyCam(viewTarget(current)); placeViewer(); if (galGo) galGo.again(); }
  else if (!tw) { camera.fov = walkFov(); camera.updateProjectionMatrix(); }
}
addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (tw) stepTween(now);
  else if (state === 'walk' || state === 'intro') {
    // kirish oynasida personaj kameraga qarab turadi: tanlangan qiyofa ko'rinsin
    if (state === 'intro') player.rot = yaw + Math.PI - 0.45;
    updatePlayer(state === 'walk' ? dt : 0);
    if (state === 'intro' && body) body.mixer.update(dt);
    updateCamera();
    if (state === 'walk') setNear(findNear());
  }
  room.update(dt);
  room.send(now, player.x, player.z, player.rot, state === 'walk' ? player.speed : 0);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

async function loadProjects() {
  try {
    const res = await fetch('/api/projects');
    if (!res.ok) throw new Error(res.status);
    return await res.json();
  } catch (e) {
    const n = $('note'); n.textContent = "Loyihalarni yuklab bo'lmadi, sahifani yangilang"; n.hidden = false;
    return [];
  }
}

const fontWait = Promise.all(['700 64px Unbounded', '600 32px Manrope'].map(f => document.fonts.load(f)));
const [projects] = await Promise.all([loadProjects(), Promise.race([fontWait, new Promise(r => setTimeout(r, 3000))]).catch(() => {})]);
for (const p of projects) if (SLOTS[p.slot]) addPoster(p, SLOTS[p.slot]);
requestAnimationFrame(frame);
const g0 = store.get('portfolio_g') === 'f' ? 'f' : 'm';
for (const b of document.querySelectorAll('#sex button')) b.setAttribute('aria-checked', String(b.dataset.g === g0));
await setMyLook(randomLook(g0));
$('start').disabled = false; $('start').textContent = 'Xonaga kirish';
