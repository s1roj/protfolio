const { WebSocketServer } = require('ws');
const { ROOM } = require('../config/constants');

// Hammaga bitta xona: kim kirsa, boshqalarni ko'radi. Holat faqat xotirada — server qayta ishga tushsa, odamlar qayta ulanadi.

function cleanName(raw) {
  const name = String(raw ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim();
  return name.length >= ROOM.NAME_MIN && name.length <= ROOM.NAME_MAX ? name : null;
}

function cleanLook(raw) {
  const g = raw && raw.g;
  const v = raw && raw.v;
  if ((g !== 'm' && g !== 'f') || !Number.isInteger(v) || v < 0 || v >= ROOM.LOOKS_PER_GENDER) return null;
  return { g, v };
}

// <> qoldiriladi: chat matni brauzerda textContent va canvas orqali chiqadi, HTML sifatida emas
function cleanText(raw) {
  const text = String(raw ?? '').replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim();
  return text ? [...text].slice(0, ROOM.CHAT_MAX).join('') : null;
}

const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const round = (v, k) => Math.round(v * k) / k;

// Brauzer boshqa saytdan ulanmasin (Origin bo'lmasa — brauzer emas, qoldiramiz)
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

function attachRoom(server) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });
  const players = new Map();
  let nextId = 1;
  let dirty = false;

  const pub = (p) => ({ id: p.id, name: p.name, look: p.look, x: p.x, z: p.z, r: p.r, s: p.s });
  function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
  function broadcast(msg, except) {
    const data = JSON.stringify(msg);
    for (const p of players.values()) if (p.ws !== except && p.ws.readyState === 1) p.ws.send(data);
  }

  wss.on('connection', (ws, req) => {
    if (!sameOrigin(req)) return ws.close(1008, 'origin');
    let me = null;
    let budget = ROOM.MSG_PER_SEC;
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });

    ws.on('message', (buf) => {
      if (--budget < 0) return ws.close(1008, 'rate');
      let m;
      try { m = JSON.parse(buf); } catch { return; }
      if (!m || typeof m !== 'object') return;

      if (m.t === 'join') {
        const name = cleanName(m.name);
        const look = cleanLook(m.look);
        if (!name || !look) return send(ws, { t: 'error', message: "Ism 2-20 belgi bo'lsin" });
        if (me) {
          Object.assign(me, { name, look });
          return broadcast({ t: 'update', p: pub(me) });
        }
        if (players.size >= ROOM.MAX_PLAYERS) { send(ws, { t: 'full' }); return ws.close(1000, 'full'); }
        me = { id: nextId++, ws, name, look, x: 0, z: 0, r: 0, s: 0 };
        const pos = m.pos && [num(m.pos.x, -ROOM.HALF_W, ROOM.HALF_W), num(m.pos.z, -ROOM.HALF_D, ROOM.HALF_D)];
        if (pos && pos[0] !== null && pos[1] !== null) [me.x, me.z] = pos;
        send(ws, { t: 'welcome', id: me.id, players: [...players.values()].map(pub) });
        players.set(me.id, me);
        broadcast({ t: 'join', p: pub(me) }, ws);
        return;
      }

      if (m.t === 'move' && me) {
        const x = num(m.x, -ROOM.HALF_W, ROOM.HALF_W);
        const z = num(m.z, -ROOM.HALF_D, ROOM.HALF_D);
        const r = num(m.r, -1e4, 1e4);
        const s = num(m.s, 0, 10);
        if (x === null || z === null || r === null || s === null) return;
        Object.assign(me, { x: round(x, 100), z: round(z, 100), r: round(r, 100), s: round(s, 100), moved: true });
        dirty = true;
        return;
      }

      if (m.t === 'emote' && me) {
        if (!Number.isInteger(m.e) || m.e < 0 || m.e >= ROOM.EMOTES) return;
        const now = Date.now();
        if (now - (me.lastEmote || 0) < 500) return;
        me.lastEmote = now;
        return broadcast({ t: 'emote', id: me.id, e: m.e }, ws);
      }

      if (m.t === 'chat' && me) {
        const text = cleanText(m.text);
        if (!text) return;
        const now = Date.now();
        me.chats = (me.chats || []).filter((t) => now - t < 10_000);
        if (me.chats.length >= ROOM.CHAT_PER_10S) return send(ws, { t: 'error', message: 'Biroz sekinroq yozing' });
        me.chats.push(now);
        broadcast({ t: 'chat', id: me.id, name: me.name, text });
      }
    });

    ws.on('close', () => {
      if (!me) return;
      players.delete(me.id);
      broadcast({ t: 'leave', id: me.id });
    });
    ws.on('error', () => {});
    ws.budgetTimer = setInterval(() => { budget = ROOM.MSG_PER_SEC; }, 1000);
    ws.once('close', () => clearInterval(ws.budgetTimer));
  });

  // joylashuvlar har tikda bitta xabar bo'lib ketadi: [id, x, z, burilish, tezlik]
  const tick = setInterval(() => {
    if (!dirty) return;
    dirty = false;
    const s = [];
    for (const p of players.values()) if (p.moved) { s.push([p.id, p.x, p.z, p.r, p.s]); p.moved = false; }
    if (s.length) broadcast({ t: 'state', s });
  }, 1000 / ROOM.TICK_HZ);

  // uzilib qolgan (telefon uxlagan) ulanishlar xonada "qotib" qolmasligi uchun
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false;
      ws.ping();
    }
  }, ROOM.PING_MS);

  wss.on('close', () => { clearInterval(tick); clearInterval(heartbeat); });
  return wss;
}

module.exports = { attachRoom, cleanName, cleanLook, cleanText };
