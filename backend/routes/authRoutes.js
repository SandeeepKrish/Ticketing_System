const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { loginBurstLimiter, loginLimiter, changePasswordLimiter } = require('../middleware/rateLimit');
const c = require('../controllers/authController');

router.post('/login', loginBurstLimiter, loginLimiter,
  [body('username').isString().withMessage('Username is required').bail().trim().notEmpty().withMessage('Username is required'), body('password').isString().withMessage('Password is required').bail().notEmpty().withMessage('Password is required')],
  validate, c.login);
router.post('/logout', protect, c.logout);
router.get('/me', protect, c.me);
router.post('/change-password', protect, changePasswordLimiter,
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
    body('newPassword').isString().isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
      .matches(/[A-Za-z]/).withMessage('New password must contain a letter').matches(/\d/).withMessage('New password must contain a number'),
  ],
  validate, c.changePassword);

module.exports = router;
