const { DEFAULT_COLOR } = require('../config/constants');

function toHex(input) {
  const s = String(input || '').trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3})$/);
  if (m) return '#' + m[1].split('').map((c) => c + c).join('');
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  m = s.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
  if (m) return '#' + m.slice(1, 4).map((x) => Math.min(255, +x).toString(16).padStart(2, '0')).join('');
  return null;
}

// Oq, qora va kulrang rang loyiha rangi sifatida yaramaydi
function isColorful(hex) {
  if (!hex) return false;
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max - min >= 40 && max >= 50 && min <= 225;
}

function cleanTitle(title) {
  const first = String(title || '').split(/\s+[|•·—–-]\s+/)[0].replace(/\s+/g, ' ').trim();
  return first.slice(0, 60);
}

function clip(text, max) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : cut.length) + '…';
}

// raw — sahifadan olingan xom ma'lumot (services/inspector.js)
function buildMeta(raw, url) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  const theme = toHex(raw && raw.theme);
  const accent = toHex(raw && raw.accent);
  return {
    name: cleanTitle(raw && raw.title) || host,
    subtitle: host,
    about: clip(raw && raw.description, 400),
    color: isColorful(theme) ? theme : isColorful(accent) ? accent : DEFAULT_COLOR,
  };
}

module.exports = { buildMeta, toHex, isColorful, cleanTitle };
