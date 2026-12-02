const fs = require('node:fs/promises');
const path = require('node:path');
const Project = require('../models/project');
const { enqueue, removeFile } = require('../services/jobQueue');
const { normalizeUrl, assertPublicHost } = require('../utils/safeUrl');
const { SHOT_DIR } = require('../utils/uploadPath');
const { SLOT_COUNT, MAX_GALLERY_IMAGES } = require('../config/constants');

const PUBLIC_FIELDS = ['kind', 'name', 'subtitle', 'about', 'features', 'color', 'slot', 'url', 'screenshot', 'images', 'embeddable'];

function toPublic(p) {
  const out = { id: p._id };
  for (const k of PUBLIC_FIELDS) out[k] = p[k];
  return out;
}

function parseSlot(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n >= SLOT_COUNT) {
    const err = new Error(`Joy raqami 0 dan ${SLOT_COUNT - 1} gacha bo'lsin`);
    err.status = 400;
    throw err;
  }
  return n;
}

// Joy band bo'lsa, u yerdagi loyiha shu loyihaning eski joyiga o'tadi (eski joyi bo'lmasa — omborga)
async function moveToSlot(project, target) {
  if (target === project.slot) return;
  const from = project.slot;
  const other = target === null ? null : await Project.findOne({ slot: target, _id: { $ne: project._id } });
  await Project.updateOne({ _id: project._id }, { $set: { slot: null } });
  if (other) await Project.updateOne({ _id: other._id }, { $set: { slot: from } });
  if (target !== null) await Project.updateOne({ _id: project._id }, { $set: { slot: target } });
  project.slot = target;
}

async function checkedUrl(input) {
  const url = normalizeUrl(input);
  await assertPublicHost(url);
  return url;
}

function sendError(res, err) {
  return res.status(err.status || 400).json({ message: err.message });
}

async function listPublic(req, res) {
  const projects = await Project.find({ slot: { $ne: null }, hidden: false, screenshot: { $ne: null } }).sort({ slot: 1 });
  res.set('Cache-Control', 'no-cache');
  res.json(projects.map(toPublic));
}

async function listAdmin(req, res) {
  const projects = await Project.find().sort({ slot: 1, created_at: -1 });
  res.json(projects);
}

async function getOne(req, res) {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: 'Loyiha topilmadi' });
  res.json(project);
}

async function create(req, res) {
  const gallery = req.body.kind === 'gallery';
  let url = '', slot;
  try {
    if (!gallery || String(req.body.url || '').trim()) url = await checkedUrl(req.body.url);
    slot = parseSlot(req.body.slot);
  } catch (err) {
    return sendError(res, err);
  }
  if (gallery) {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ message: 'Loyiha nomini kiriting' });
    const project = await Project.create({ kind: 'gallery', url, name, status: 'ready', auto_refresh: false });
    await moveToSlot(project, slot);
    return res.status(201).json(await Project.findById(project._id));
  }
  const host = new URL(url).hostname.replace(/^www\./, '');
  const project = await Project.create({ url, name: host, subtitle: host });
  await moveToSlot(project, slot);
  enqueue(project._id, 'full');
  res.status(201).json(await Project.findById(project._id));
}

const EDITABLE = ['name', 'subtitle', 'about', 'color', 'hidden', 'auto_refresh'];

async function update(req, res) {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: 'Loyiha topilmadi' });
  const body = req.body;

  for (const k of EDITABLE) if (body[k] !== undefined) project[k] = body[k];
  if (body.features !== undefined) {
    if (!Array.isArray(body.features)) return res.status(400).json({ message: "Imkoniyatlar ro'yxat bo'lsin" });
    project.features = body.features.map((f) => String(f).trim()).filter(Boolean);
  }
  const gallery = project.kind === 'gallery';
  if (gallery) project.auto_refresh = false;
  let urlChanged = false;
  if (body.url !== undefined) {
    let url = '';
    if (!gallery || String(body.url).trim()) {
      try { url = await checkedUrl(body.url); } catch (err) { return sendError(res, err); }
    }
    if (url !== project.url) {
      project.url = url;
      if (!gallery) { project.status = 'processing'; project.error = null; urlChanged = true; }
    }
  }
  // galereyada tartiblash va o'chirish: faqat mavjud rasmlarning yangi tartibi qabul qilinadi
  let dropped = [];
  if (gallery && body.images !== undefined) {
    const next = Array.isArray(body.images) ? body.images.map(String) : null;
    if (!next || new Set(next).size !== next.length || next.some((x) => !project.images.includes(x))) {
      return res.status(400).json({ message: "Rasmlar ro'yxati noto'g'ri, sahifani yangilang" });
    }
    dropped = project.images.filter((x) => !next.includes(x));
    project.images = next;
    project.screenshot = next[0] || null;
  }
  let slot;
  if (body.slot !== undefined) {
    try { slot = parseSlot(body.slot); } catch (err) { return sendError(res, err); }
  }

  await project.validate();
  // faqat admin o'zgartiradigan maydonlar yoziladi — navbatdagi ish yozayotgan skrinshot bosilib ketmasin
  const fields = {};
  for (const k of [...EDITABLE, 'features', 'url', 'status', 'error']) fields[k] = project[k];
  if (gallery) Object.assign(fields, { images: project.images, screenshot: project.screenshot });
  await Project.updateOne({ _id: project._id }, { $set: fields });
  for (const f of dropped) await removeFile(f);
  if (slot !== undefined) await moveToSlot(project, slot);
  if (urlChanged) enqueue(project._id, 'full');
  res.json(await Project.findById(project._id));
}

// mode=full — nom va tavsif ham qaytadan olinadi (qo'lda yozilgani almashadi)
async function refresh(req, res) {
  const mode = req.body.mode === 'full' ? 'full' : 'shot';
  const project = await Project.findOneAndUpdate({ _id: req.params.id, kind: { $ne: 'gallery' } }, { $set: { status: 'processing', error: null } }, { new: true });
  if (!project) return res.status(404).json({ message: 'Loyiha topilmadi' });
  enqueue(project._id, mode);
  res.json(project);
}

function imageType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

async function saveImage(project, file) {
  const ext = file && imageType(file.buffer);
  if (!ext) return null;
  const name = `${project._id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  await fs.mkdir(SHOT_DIR, { recursive: true });
  await fs.writeFile(path.join(SHOT_DIR, name), file.buffer);
  return `/uploads/shots/${name}`;
}

// Qo'lda yuklangan rasmni haftalik yangilash bosib ketmasligi uchun auto_refresh o'chiriladi
async function uploadShot(req, res) {
  const project = await Project.findOne({ _id: req.params.id, kind: { $ne: 'gallery' } });
  if (!project) return res.status(404).json({ message: 'Loyiha topilmadi' });
  const file = await saveImage(project, req.file);
  if (!file) return res.status(400).json({ message: 'Faqat JPG, PNG yoki WEBP rasm' });

  const old = project.screenshot;
  Object.assign(project, { screenshot: file, screenshot_at: new Date(), auto_refresh: false, status: 'ready', error: null });
  await project.save();
  await removeFile(old);
  res.json(project);
}

async function addImage(req, res) {
  const project = await Project.findOne({ _id: req.params.id, kind: 'gallery' });
  if (!project) return res.status(404).json({ message: 'Loyiha topilmadi' });
  const full = { message: `Ko'pi bilan ${MAX_GALLERY_IMAGES} ta rasm` };
  if (project.images.length >= MAX_GALLERY_IMAGES) return res.status(400).json(full);
  const file = await saveImage(project, req.file);
  if (!file) return res.status(400).json({ message: 'Faqat JPG, PNG yoki WEBP rasm' });

  // bir nechta rasm birdan yuklansa ham chegaradan oshmasligi uchun shart so'rovning o'zida
  const updated = await Project.findOneAndUpdate(
    { _id: project._id, [`images.${MAX_GALLERY_IMAGES - 1}`]: { $exists: false } },
    { $push: { images: file } },
    { new: true },
  );
  if (!updated) {
    await removeFile(file);
    return res.status(400).json(full);
  }
  if (updated.screenshot !== updated.images[0]) {
    await Project.updateOne({ _id: project._id }, { $set: { screenshot: updated.images[0], screenshot_at: new Date() } });
  }
  res.json(await Project.findById(project._id));
}

async function remove(req, res) {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) return res.status(404).json({ message: 'Loyiha topilmadi' });
  for (const f of new Set([project.screenshot, ...project.images])) await removeFile(f);
  res.status(204).end();
}

module.exports = { listPublic, listAdmin, getOne, create, update, refresh, uploadShot, addImage, remove, imageType };
