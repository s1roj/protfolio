const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/admin');
const { TOKEN_TTL } = require('../config/constants');

// login topilmaganda ham bcrypt ishlaydi — javob vaqtidan login borligini bilib bo'lmasin
const DUMMY_HASH = bcrypt.hashSync('dummy-password-1', 10);

async function login(req, res) {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!username || !password) return res.status(400).json({ message: 'Login va parolni kiriting' });

  const admin = await Admin.findOne({ username });
  const ok = await bcrypt.compare(password, admin ? admin.password_hash : DUMMY_HASH);
  if (!admin || !ok) return res.status(401).json({ message: "Login yoki parol noto'g'ri" });

  const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: TOKEN_TTL, algorithm: 'HS256' });
  res.json({ token, username: admin.username });
}

function me(req, res) {
  res.json({ username: req.admin.username });
}

module.exports = { login, me };
