// Haqiqiy MongoDB kerak (alohida baza). Ishga tushirish: npm run test:integration
const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

process.env.JOBS = 'off';
process.env.ALLOW_PRIVATE_URLS = 'true';
process.env.JWT_SECRET = 'x'.repeat(40);
const MONGO = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/portfolio_test';

const { createApp } = require('../../app');
const Admin = require('../../models/admin');
const Project = require('../../models/project');

let base, server, token;

async function api(method, path, body, auth = true) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(auth && token ? { authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}

test.before(async () => {
  await mongoose.connect(MONGO);
  await mongoose.connection.dropDatabase();
  await Project.syncIndexes();
  await Admin.create({ username: 'sinov', password_hash: await bcrypt.hash('sinov-parol-1', 4) });
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("kirish: noto'g'ri parol 401, to'g'risi token beradi", async () => {
  assert.equal((await api('POST', '/api/auth/login', { username: 'sinov', password: 'xato' })).status, 401);
  const ok = await api('POST', '/api/auth/login', { username: 'SINOV', password: 'sinov-parol-1' });
  assert.equal(ok.status, 200);
  token = ok.body.token;
});

test('admin yo\'llari tokensiz yopiq', async () => {
  assert.equal((await api('GET', '/api/admin/projects', null, false)).status, 401);
});

test("yangi sayt bo'sh joyga tushadi, band joyga qo'shilsa eskisi omborga o'tadi", async () => {
  const a = await api('POST', '/api/admin/projects', { url: 'a.example.uz', slot: 0 });
  assert.equal(a.status, 201);
  assert.equal(a.body.slot, 0);
  assert.equal(a.body.url, 'https://a.example.uz/');
  assert.equal(a.body.status, 'processing');

  const b = await api('POST', '/api/admin/projects', { url: 'b.example.uz', slot: 0 });
  assert.equal(b.body.slot, 0);
  const aNow = await api('GET', `/api/admin/projects/${a.body._id}`);
  assert.equal(aNow.body.slot, null);
});

test("joyni almashtirish: ikki loyiha o'rin almashadi", async () => {
  const list = (await api('GET', '/api/admin/projects')).body;
  const b = list.find((p) => p.slot === 0);
  const c = (await api('POST', '/api/admin/projects', { url: 'c.example.uz', slot: 5 })).body;

  const moved = await api('PATCH', `/api/admin/projects/${c._id}`, { slot: 0 });
  assert.equal(moved.body.slot, 0);
  assert.equal((await api('GET', `/api/admin/projects/${b._id}`)).body.slot, 5);

  assert.equal((await api('PATCH', `/api/admin/projects/${c._id}`, { slot: 16 })).status, 400);
});

test("tahrirlash: maydonlar saqlanadi, noto'g'ri rang rad etiladi", async () => {
  const p = (await api('GET', '/api/admin/projects')).body.find((x) => x.slot === 0);
  const r = await api('PATCH', `/api/admin/projects/${p._id}`, { name: 'Examin', about: 'Onlayn test', features: ['Test', ' ', 'Natija'] });
  assert.equal(r.body.name, 'Examin');
  assert.deepEqual(r.body.features, ['Test', 'Natija']);
  assert.equal((await api('PATCH', `/api/admin/projects/${p._id}`, { color: 'qizil' })).status, 400);
});

test("ommaviy ro'yxat: faqat joyi va rasmi bor, yashirilmagan loyihalar", async () => {
  const all = (await api('GET', '/api/admin/projects')).body;
  const [p0, p5] = [all.find((x) => x.slot === 0), all.find((x) => x.slot === 5)];
  await Project.updateMany({}, { $set: { screenshot: '/uploads/shots/x.jpg', status: 'ready' } });
  await api('PATCH', `/api/admin/projects/${p5._id}`, { hidden: true });

  const pub = await api('GET', '/api/projects', null, false);
  assert.deepEqual(pub.body.map((x) => x.slot), [0]);
  assert.equal(pub.body[0].id, p0._id);
  assert.equal(pub.body[0].hidden, undefined);
});

test("o'chirish", async () => {
  const p = (await api('GET', '/api/admin/projects')).body[0];
  assert.equal((await api('DELETE', `/api/admin/projects/${p._id}`)).status, 204);
  assert.equal((await api('GET', `/api/admin/projects/${p._id}`)).status, 404);
  assert.equal((await api('GET', '/api/admin/projects/notogri-id')).status, 404);
});

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4b40000000049454e44ae426082', 'hex');

async function upload(id) {
  const form = new FormData();
  form.append('image', new Blob([PNG], { type: 'image/png' }), 'a.png');
  const res = await fetch(`${base}/api/admin/projects/${id}/images`, { method: 'POST', headers: { authorization: 'Bearer ' + token }, body: form });
  return { status: res.status, body: await res.json() };
}

test('galereya: havolasiz yaratiladi, rasmlar qo\'shiladi, tartiblanadi va o\'chiriladi', async () => {
  assert.equal((await api('POST', '/api/admin/projects', { kind: 'gallery', slot: 9 })).status, 400);
  const g = await api('POST', '/api/admin/projects', { kind: 'gallery', name: 'Bot', slot: 9 });
  assert.equal(g.status, 201);
  assert.equal(g.body.url, '');
  assert.equal(g.body.status, 'ready');

  const id = g.body._id;
  await upload(id);
  const two = await upload(id);
  assert.equal(two.body.images.length, 2);
  assert.equal(two.body.screenshot, two.body.images[0]);

  const [a, b] = two.body.images;
  const re = await api('PATCH', `/api/admin/projects/${id}`, { images: [b, a], url: 't.me/sinov_bot' });
  assert.equal(re.body.screenshot, b);
  assert.equal(re.body.url, 'https://t.me/sinov_bot');
  assert.equal((await api('PATCH', `/api/admin/projects/${id}`, { images: [b, '/uploads/shots/begona.jpg'] })).status, 400);

  const one = await api('PATCH', `/api/admin/projects/${id}`, { images: [a], url: '' });
  assert.deepEqual(one.body.images, [a]);
  assert.equal(one.body.url, '');

  assert.equal((await api('POST', `/api/admin/projects/${id}/refresh`, {})).status, 404);
  const pub = (await api('GET', '/api/projects', null, false)).body.find((x) => x.id === id);
  assert.equal(pub.kind, 'gallery');
  assert.deepEqual(pub.images, [a]);
  assert.equal((await api('DELETE', `/api/admin/projects/${id}`)).status, 204);
});
