const puppeteer = require('puppeteer');
const { canEmbed } = require('../utils/embed');
const { SHOT_WIDTH, SHOT_HEIGHT, SHOT_QUALITY, PAGE_TIMEOUT_MS, SETTLE_MS } = require('../config/constants');

class InspectError extends Error {}

// Brauzer ichida ishlaydi: nom, tavsif va sayt rangini yig'adi
function readPage() {
  const pick = (sel) => (document.querySelector(sel)?.getAttribute('content') || '').trim();
  const score = {};
  for (const el of document.querySelectorAll('button, a, [role="button"], [class*="btn"], header, nav')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.top > innerHeight * 1.5) continue;
    const m = getComputedStyle(el).backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/);
    if (!m || (m[4] !== undefined && +m[4] < 0.6)) continue;
    const [r1, g1, b1] = [+m[1], +m[2], +m[3]];
    const max = Math.max(r1, g1, b1), min = Math.min(r1, g1, b1);
    if (max - min < 40 || max < 50 || min > 225) continue;
    const key = `rgb(${r1},${g1},${b1})`;
    score[key] = (score[key] || 0) + 1 + Math.min(r.width * r.height, 40000) / 10000;
  }
  const accent = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return {
    title: pick('meta[property="og:site_name"]') || pick('meta[property="og:title"]') || document.title,
    description: pick('meta[name="description"]') || pick('meta[property="og:description"]'),
    theme: pick('meta[name="theme-color"]'),
    accent: accent ? accent[0] : '',
  };
}

async function inspectSite(url, { siteOrigin, withMeta }) {
  const args = process.env.CHROME_NO_SANDBOX === 'true' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
  const browser = await puppeteer.launch({ headless: true, args });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: SHOT_WIDTH, height: SHOT_HEIGHT, deviceScaleFactor: 1 });
    // xona yorug', plakat ham saytning yorug' ko'rinishida bo'lsin
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
    const res = await page.goto(url, { waitUntil: 'load', timeout: PAGE_TIMEOUT_MS });
    if (!res) throw new InspectError("Sayt javob bermadi");
    if (res.status() >= 400) throw new InspectError(`Sayt ${res.status()} xato qaytardi`);
    await page.waitForNetworkIdle({ idleTime: 500, timeout: 8000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    const shot = await page.screenshot({ type: 'jpeg', quality: SHOT_QUALITY });
    const meta = withMeta ? await page.evaluate(readPage) : null;
    return { shot: Buffer.from(shot), embeddable: canEmbed(res.headers(), siteOrigin), meta };
  } finally {
    await browser.close();
  }
}

function friendlyError(err) {
  if (err instanceof InspectError || err.name === 'UrlError') return err.message;
  const msg = String(err && err.message);
  if (err && err.name === 'TimeoutError') return `Sayt ${PAGE_TIMEOUT_MS / 1000} soniyada ochilmadi`;
  if (msg.includes('ERR_NAME_NOT_RESOLVED')) return 'Bunday sayt topilmadi (domen ishlamayapti)';
  if (msg.includes('ERR_CONNECTION_REFUSED')) return 'Sayt ulanishni rad etdi';
  if (msg.includes('ERR_CERT')) return 'Saytning SSL sertifikatida muammo bor';
  return "Saytni ochib bo'lmadi";
}

module.exports = { inspectSite, friendlyError, InspectError };
