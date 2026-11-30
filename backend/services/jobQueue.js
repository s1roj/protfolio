const fs = require('node:fs/promises');
const path = require('node:path');
const Project = require('../models/project');
const { inspectSite, friendlyError } = require('./inspector');
const { assertPublicHost } = require('../utils/safeUrl');
const { buildMeta } = require('../utils/meta');
const { SHOT_DIR, shotFile } = require('../utils/uploadPath');
const { REFRESH_EVERY_DAYS, REFRESH_CHECK_MS } = require('../config/constants');

// Bir vaqtda bitta Chrome: kichik serverda xotira yetishi uchun ishlar navbat bilan bajariladi.
// mode: 'full' — skrinshot + nom/tavsif/rang; 'shot' — faqat skrinshot va iframe tekshiruvi
const queue = [];
let running = false;

function enqueue(id, mode) {
  if (process.env.JOBS === 'off') return;
  const key = String(id);
  const same = queue.find((j) => j.id === key);
  if (same) { if (mode === 'full') same.mode = 'full'; return; }
  queue.push({ id: key, mode });
  run();
}

async function run() {
  if (running) return;
  running = true;
  while (queue.length) {
    const job = queue.shift();
    try { await processJob(job); } catch (err) { console.error('[navbat]', job.id, err.message); }
  }
  running = false;
}

async function removeFile(publicPath) {
  const file = shotFile(publicPath);
  if (file) await fs.unlink(file).catch(() => {});
}

async function processJob({ id, mode }) {
  const project = await Project.findById(id);
  if (!project) return;
  const url = project.url;
  try {
    await assertPublicHost(url);
    const r = await inspectSite(url, { siteOrigin: process.env.SITE_ORIGIN, withMeta: mode === 'full' });
    const name = `${id}-${Date.now()}.jpg`;
    await fs.mkdir(SHOT_DIR, { recursive: true });
    await fs.writeFile(path.join(SHOT_DIR, name), r.shot);
    const set = {
      screenshot: `/uploads/shots/${name}`, screenshot_at: new Date(),
      embeddable: r.embeddable, status: 'ready', error: null,
    };
    if (mode === 'full') Object.assign(set, buildMeta(r.meta, url));
    // ish davomida admin manzilni almashtirgan yoki loyihani o'chirgan bo'lsa, natija tashlanadi
    const before = await Project.findOneAndUpdate({ _id: id, url }, { $set: set });
    if (!before) return removeFile(set.screenshot);
    if (before.screenshot !== set.screenshot) await removeFile(before.screenshot);
  } catch (err) {
    await Project.updateOne(
      { _id: id, url },
      [{ $set: { error: friendlyError(err), status: { $cond: [{ $ifNull: ['$screenshot', false] }, 'ready', 'error'] } } }],
      { updatePipeline: true },
    );
  }
}

async function refreshStale() {
  const old = new Date(Date.now() - REFRESH_EVERY_DAYS * 864e5);
  const stale = await Project.find({ auto_refresh: true, status: { $ne: 'processing' }, screenshot_at: { $lt: old } }, '_id');
  for (const p of stale) enqueue(p._id, 'shot');
}

async function startScheduler() {
  // server ish o'rtasida to'xtagan bo'lsa, chala qolganlar qayta boshlanadi
  const stuck = await Project.find({ status: 'processing' }, '_id');
  for (const p of stuck) enqueue(p._id, 'full');
  setInterval(() => refreshStale().catch((e) => console.error('[yangilash]', e.message)), REFRESH_CHECK_MS).unref();
  setTimeout(() => refreshStale().catch(() => {}), 60_000).unref();
}

module.exports = { enqueue, startScheduler, removeFile };
