const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const c = require('../controllers/authController');

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many login attempts. Try again in 15 minutes.' } });

router.post('/login', loginLimiter,
  [body('username').isString().withMessage('Username is required').bail().trim().notEmpty().withMessage('Username is required'), body('password').isString().withMessage('Password is required').bail().notEmpty().withMessage('Password is required')],
  validate, c.login);
router.post('/logout', protect, c.logout);
router.get('/me', protect, c.me);
router.post('/change-password', protect,
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
    body('newPassword').isString().isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
      .matches(/[A-Za-z]/).withMessage('New password must contain a letter').matches(/\d/).withMessage('New password must contain a number'),
  ],
  validate, c.changePassword);

module.exports = router;
