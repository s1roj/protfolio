const mongoose = require('mongoose');
const { SLOT_COUNT, DEFAULT_COLOR } = require('../config/constants');

const projectSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true, maxlength: 500 },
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
