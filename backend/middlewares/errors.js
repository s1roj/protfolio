function notFound(req, res) {
  res.status(404).json({ message: 'Topilmadi' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Rasm 5 MB dan katta' : 'Faylni yuklab bo\'lmadi';
    return res.status(400).json({ message });
  }
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first ? first.message : "Ma'lumot noto'g'ri" });
  }
  if (err.name === 'CastError') return res.status(404).json({ message: 'Topilmadi' });
  if (err.code === 11000) return res.status(409).json({ message: 'Bu joy band, sahifani yangilang' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: "So'rov noto'g'ri" });

  console.error(err);
  const message = process.env.NODE_ENV === 'production' ? 'Serverda xato' : err.message;
  res.status(500).json({ message });
}

module.exports = { notFound, errorHandler };
