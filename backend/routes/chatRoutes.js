const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { chatLimiter } = require('../middleware/rateLimit');
const c = require('../controllers/chatController');

router.use(protect);
router.post(
  '/',
  chatLimiter,
  [body('messages').isArray({ min: 1, max: 30 }).withMessage('Messages must be a non-empty list')],
  validate,
  c.ask
);

module.exports = router;
