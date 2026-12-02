const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const WebSocket = require('ws');
const { attachRoom, cleanName, cleanLook, cleanText } = require('../services/room');
const { ROOM } = require('../config/constants');

test('ism: bo\'sh joylar qisqaradi, boshqaruv belgilari va <> olinadi, uzunlik 2-20', () => {
  assert.equal(cleanName('  Ali   Vali '), 'Ali Vali');
  assert.equal(cleanName('<b>Siroj</b>'), 'bSiroj/b');
  assert.equal(cleanName('A'), null);
  assert.equal(cleanName('x'.repeat(21)), null);
  assert.equal(cleanName(null), null);
});

test("chat matni: boshqaruv belgilari olinadi, CHAT_MAX belgigacha qisqaradi, bo'sh bo'lsa null", () => {
  assert.equal(cleanText('  salom\u202e  hammaga\n '), 'salom hammaga');
  assert.equal(cleanText('a < b'), 'a < b');
  assert.equal([...cleanText('x'.repeat(400))].length, ROOM.CHAT_MAX);
  assert.equal(cleanText('   '), null);
  assert.equal(cleanText(undefined), null);
});

test('qiyofa: faqat m/f va 0..LOOKS_PER_GENDER-1', () => {
  assert.deepEqual(cleanLook({ g: 'f', v: 0 }), { g: 'f', v: 0 });
  assert.equal(cleanLook({ g: 'x', v: 0 }), null);
  assert.equal(cleanLook({ g: 'm', v: ROOM.LOOKS_PER_GENDER }), null);
  assert.equal(cleanLook({ g: 'm', v: 1.5 }), null);
});

test('xona chegarasi shared/slots.js bilan bir xil', async () => {
  const { W, D } = await import('../../shared/slots.js');
  assert.equal(ROOM.HALF_W, W / 2);
  assert.equal(ROOM.HALF_D, D / 2);
});

function client(url) {
  const ws = new WebSocket(url);
  const inbox = [];
  const waiters = [];
  ws.on('message', (b) => {
    const m = JSON.parse(b);
    const i = waiters.findIndex((w) => w.t === m.t);
    if (i >= 0) waiters.splice(i, 1)[0].done(m); else inbox.push(m);
  });
  ws.next = (t) => new Promise((done) => {
    const i = inbox.findIndex((m) => m.t === t);
    if (i >= 0) done(inbox.splice(i, 1)[0]); else waiters.push({ t, done });
  });
  ws.json = (m) => ws.send(JSON.stringify(m));
  return new Promise((ok) => ws.on('open', () => ok(ws)));
}

test('ikki kishi bir-birini ko\'radi, harakat yetib boradi, chiqqani bilinadi', async () => {
  const server = http.createServer();
  const wss = attachRoom(server);
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `ws://127.0.0.1:${server.address().port}/ws`;
  try {
    const a = await client(url);
    a.json({ t: 'join', name: 'Ali', look: { g: 'm', v: 1 }, pos: { x: 99, z: 2 } });
    const wa = await a.next('welcome');
    assert.deepEqual(wa.players, []);

    const b = await client(url);
    b.json({ t: 'join', name: 'Laylo', look: { g: 'f', v: 2 } });
    const wb = await b.next('welcome');
    assert.equal(wb.players.length, 1);
    assert.equal(wb.players[0].name, 'Ali');
    assert.equal(wb.players[0].x, ROOM.HALF_W);

    const joined = await a.next('join');
    assert.equal(joined.p.name, 'Laylo');
    assert.deepEqual(joined.p.look, { g: 'f', v: 2 });

    b.json({ t: 'move', x: 1.234, z: -2, r: 0.5, s: 1.3 });
    const st = await a.next('state');
    assert.deepEqual(st.s.find((r) => r[0] === wb.id), [wb.id, 1.23, -2, 0.5, 1.3]);

    b.json({ t: 'emote', e: 3 });
    assert.deepEqual(await a.next('emote'), { t: 'emote', id: wb.id, e: 3 });
    b.json({ t: 'emote', e: ROOM.EMOTES });

    b.json({ t: 'chat', text: '  salom\u0007 ' });
    const ca = await a.next('chat');
    const cb = await b.next('chat');
    assert.deepEqual(ca, { t: 'chat', id: wb.id, name: 'Laylo', text: 'salom' });
    assert.deepEqual(cb, ca);
    for (let i = 1; i < ROOM.CHAT_PER_10S; i++) b.json({ t: 'chat', text: `xabar ${i}` });
    b.json({ t: 'chat', text: 'ortiqcha' });
    assert.equal((await b.next('error')).message, 'Biroz sekinroq yozing');

    b.json({ t: 'join', name: 'x', look: { g: 'f', v: 0 } });
    assert.equal((await b.next('error')).t, 'error');

    b.close();
    const left = await a.next('leave');
    assert.equal(left.id, wb.id);
    a.close();
  } finally {
    wss.close();
    server.close();
  }
});

test('emotes-m.json va emotes-f.json da ROOM.EMOTES tadan klip bor', () => {
  const path = require('node:path');
  for (const g of ['m', 'f']) {
    const clips = require(path.join(__dirname, '..', '..', 'site', 'public', 'models', `emotes-${g}.json`));
    assert.equal(clips.length, ROOM.EMOTES, g);
    for (const c of clips) assert.ok(c.duration > 1 && c.tracks.length > 20, c.name);
  }
});

test("har jins uchun LOOKS_PER_GENDER ta model fayli bor (site/public/models/m1..f4.glb)", () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const dir = path.join(__dirname, '..', '..', 'site', 'public', 'models');
  for (const g of ['m', 'f']) {
    for (let i = 1; i <= ROOM.LOOKS_PER_GENDER; i++) assert.ok(fs.existsSync(path.join(dir, `${g}${i}.glb`)), `${g}${i}.glb yo'q`);
  }
});
