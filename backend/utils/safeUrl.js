const dns = require('node:dns').promises;
const net = require('node:net');

class UrlError extends Error {
  name = 'UrlError';
}

function normalizeUrl(input) {
  let raw = String(input || '').trim();
  if (!raw) throw new UrlError('Sayt manzilini kiriting');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = 'https://' + raw;
  let u;
  try { u = new URL(raw); } catch { throw new UrlError("Manzil noto'g'ri yozilgan"); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new UrlError('Faqat http yoki https manzil');
  if (u.username || u.password) throw new UrlError("Manzilda login yoki parol bo'lmasin");
  if (!u.hostname.includes('.') && !net.isIP(u.hostname)) throw new UrlError("Manzil noto'g'ri yozilgan");
  u.hash = '';
  return u.href;
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  const v = ip.toLowerCase();
  const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIp(mapped[1]);
  return v === '::' || v === '::1' || /^f[cd]/.test(v) || /^fe[89ab]/.test(v);
}

// Server ichki tarmoqdagi manzillarni (localhost, 10.x, 192.168.x ...) ochmasligi uchun
async function assertPublicHost(url, env = process.env) {
  if (env.ALLOW_PRIVATE_URLS === 'true') return;
  const { hostname } = new URL(url);
  const host = hostname.replace(/^\[|\]$/g, '');
  let addrs;
  try {
    addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  } catch {
    throw new UrlError('Bunday sayt topilmadi (domen ishlamayapti)');
  }
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) {
    throw new UrlError("Ichki tarmoq manzillariga ruxsat yo'q");
  }
}

module.exports = { normalizeUrl, isPrivateIp, assertPublicHost, UrlError };
