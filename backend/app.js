const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const authRouter = require('./routers/authRouter');
const { publicRouter, adminRouter } = require('./routers/projectRouter');
const { notFound, errorHandler } = require('./middlewares/errors');
const { UPLOAD_ROOT } = require('./utils/uploadPath');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const origins = (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  app.use(cors(origins.length ? { origin: origins } : { origin: false }));
  app.use(express.json({ limit: '100kb' }));

  // skrinshot nomida vaqt bor, shuning uchun uzoq keshlash xavfsiz
  app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '30d', immutable: true, index: false }));

  app.use('/api', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    message: { message: "Juda ko'p so'rov, birozdan keyin qayta urinib ko'ring" },
  }));
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRouter);
  app.use('/api/projects', publicRouter);
  app.use('/api/admin/projects', adminRouter);
  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
