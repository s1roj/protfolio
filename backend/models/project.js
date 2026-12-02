const mongoose = require('mongoose');
const { SLOT_COUNT, DEFAULT_COLOR, MAX_GALLERY_IMAGES } = require('../config/constants');

const projectSchema = new mongoose.Schema(
  {
    // gallery — havolasiz ilova yoki bot: plakatda va ko'rishda admin yuklagan rasmlar
    kind: { type: String, enum: ['site', 'gallery'], default: 'site' },
    // galereyada ixtiyoriy (masalan, bot yoki Play Market havolasi)
    url: {
      type: String, trim: true, maxlength: 500, default: '',
      required: [function () { return this.kind === 'site'; }, 'Sayt manzilini kiriting'],
    },
    images: {
      type: [String],
      default: [],
      validate: { validator: (v) => v.length <= MAX_GALLERY_IMAGES, message: `Rasmlar ${MAX_GALLERY_IMAGES} tadan oshmasin` },
    },
    name: { type: String, trim: true, maxlength: 60, default: '' },
    subtitle: { type: String, trim: true, maxlength: 90, default: '' },
    about: { type: String, trim: true, maxlength: 400, default: '' },
    features: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      default: [],
      validate: { validator: (v) => v.length <= 6, message: "Imkoniyatlar 6 tadan oshmasin" },
    },
    color: { type: String, match: /^#[0-9a-f]{6}$/i, default: DEFAULT_COLOR },
    // null — xonada emas (ombor)
    slot: { type: Number, min: 0, max: SLOT_COUNT - 1, default: null },
    hidden: { type: Boolean, default: false },
    // galereyada doim images[0]
    screenshot: { type: String, default: null },
    screenshot_at: { type: Date, default: null },
    // null — hali tekshirilmagan
    embeddable: { type: Boolean, default: null },
    auto_refresh: { type: Boolean, default: true },
    status: { type: String, enum: ['processing', 'ready', 'error'], default: 'processing' },
    error: { type: String, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } },
);

projectSchema.index({ slot: 1 }, { unique: true, partialFilterExpression: { slot: { $type: 'number' } } });

module.exports = mongoose.model('Project', projectSchema);
