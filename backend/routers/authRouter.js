const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { login, me } = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: "Juda ko'p urinish, 15 daqiqadan keyin qayta urinib ko'ring" },
});

router.post('/login', loginLimiter, login);
router.get('/me', authenticate, me);

module.exports = router;
