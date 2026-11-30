const jwt = require('jsonwebtoken');
const Admin = require('../models/admin');

async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ message: 'Avval tizimga kiring' });
  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    return res.status(401).json({ message: 'Sessiya tugagan, qayta kiring', expired: err.name === 'TokenExpiredError' });
  }
  const admin = await Admin.findById(payload.id, 'username');
  if (!admin) return res.status(401).json({ message: 'Sessiya tugagan, qayta kiring' });
  req.admin = admin;
  next();
}

module.exports = { authenticate };
