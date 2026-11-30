const test = require('node:test');
const assert = require('node:assert/strict');
const { canEmbed } = require('../utils/embed');
const { normalizeUrl, isPrivateIp } = require('../utils/safeUrl');
const { buildMeta, toHex, cleanTitle } = require('../utils/meta');
const { imageType } = require('../controllers/projectController');
const { SLOT_COUNT, DEFAULT_COLOR } = require('../config/constants');

const SITE = 'https://portfolio.example.uz';

test('iframe: sarlavhasiz sayt ochiladi', () => {
  assert.equal(canEmbed({}, SITE), true);
});

test('iframe: X-Frame-Options DENY va SAMEORIGIN taqiqlaydi', () => {
  assert.equal(canEmbed({ 'X-Frame-Options': 'DENY' }, SITE), false);
  assert.equal(canEmbed({ 'x-frame-options': 'sameorigin' }, SITE), false);
  assert.equal(canEmbed({ 'x-frame-options': 'ALLOW-FROM https://a.com' }, SITE), true);
});

test("iframe: CSP frame-ancestors X-Frame-Options'dan ustun", () => {
  const h = (csp) => ({ 'content-security-policy': csp, 'x-frame-options': 'DENY' });
  assert.equal(canEmbed(h("default-src 'self'; frame-ancestors *"), SITE), true);
  assert.equal(canEmbed(h("frame-ancestors 'none'"), SITE), false);
  assert.equal(canEmbed(h("frame-ancestors 'self'"), SITE), false);
  assert.equal(canEmbed(h("frame-ancestors 'self' https://portfolio.example.uz"), SITE), true);
  assert.equal(canEmbed(h('frame-ancestors *.example.uz'), SITE), true);
  assert.equal(canEmbed(h('frame-ancestors https://other.uz'), SITE), false);
  assert.equal(canEmbed(h('frame-ancestors https:'), SITE), true);
  assert.equal(canEmbed(h('frame-ancestors portfolio.example.uz:8443'), SITE), false);
});

test("iframe: CSP'siz X-Frame-Options yo'q bo'lsa boshqa CSP qoidalari to'smaydi", () => {
  assert.equal(canEmbed({ 'content-security-policy': "default-src 'self'" }, SITE), true);
});

test('manzil: sxemasiz yozilsa https qo\'shiladi, xavfli manzillar rad etiladi', () => {
  assert.equal(normalizeUrl('elms.tdmau.uz'), 'https://elms.tdmau.uz/');
  assert.equal(normalizeUrl(' http://a.uz/x#y '), 'http://a.uz/x');
  for (const bad of ['', 'javascript:alert(1)', 'ftp://a.uz', 'https://user:p@a.uz', 'localhost', 'https://intranet']) {
    assert.throws(() => normalizeUrl(bad), { name: 'UrlError' }, bad);
  }
});

test('manzil: ichki tarmoq IP manzillari aniqlanadi', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '172.20.0.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1']) {
    assert.equal(isPrivateIp(ip), true, ip);
  }
  for (const ip of ['8.8.8.8', '172.32.0.1', '2a00:1450::1']) assert.equal(isPrivateIp(ip), false, ip);
});

test("meta: nom, tavsif va rang saytdan yig'iladi", () => {
  assert.equal(cleanTitle('ELMS | Everest LMS'), 'ELMS');
  assert.equal(cleanTitle('Hisobchi — kirim-chiqim'), 'Hisobchi');
  assert.equal(toHex('#abc'), '#aabbcc');
  assert.equal(toHex('rgb(79, 138, 139)'), '#4f8a8b');

  const m = buildMeta({ title: 'Examin - Onlayn test', description: 'Test   tuzish', theme: '#ffffff', accent: 'rgb(95,143,62)' }, 'https://www.examin.uz/');
  assert.deepEqual(m, { name: 'Examin', subtitle: 'examin.uz', about: 'Test tuzish', color: '#5f8f3e' });

  const empty = buildMeta(null, 'https://kuchuk.uz');
  assert.equal(empty.name, 'kuchuk.uz');
  assert.equal(empty.color, DEFAULT_COLOR);
  assert.ok(buildMeta({ description: 'a '.repeat(400) }, 'https://a.uz').about.length <= 400);
});

test('rasm turi fayl boshidagi baytlardan aniqlanadi', () => {
  assert.equal(imageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(imageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), 'png');
  assert.equal(imageType(Buffer.from('RIFF0000WEBPVP8 ')), 'webp');
  assert.equal(imageType(Buffer.from('<svg onload=alert(1)>')), null);
});

test("joylar soni 3D xona sxemasi bilan bir xil", async () => {
  const { SLOTS } = await import('../../shared/slots.js');
  assert.equal(SLOTS.length, SLOT_COUNT);
});
