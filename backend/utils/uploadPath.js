const path = require('node:path');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const SHOT_DIR = path.join(UPLOAD_ROOT, 'shots');

// '/uploads/shots/x.jpg' -> diskdagi to'liq yo'l (faqat shots papkasi ichida)
function shotFile(publicPath) {
  if (!publicPath || !publicPath.startsWith('/uploads/shots/')) return null;
  const name = path.basename(publicPath);
  return path.join(SHOT_DIR, name);
}

module.exports = { UPLOAD_ROOT, SHOT_DIR, shotFile };
