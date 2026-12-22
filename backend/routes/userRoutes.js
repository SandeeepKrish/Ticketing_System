const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, adminOnly } = require('../middleware/auth');
const c = require('../controllers/userController');
const { USER_MENUS } = require('../utils/constants');

router.use(protect, adminOnly);

const optional = (create) => (create ? (chain) => chain : (chain) => chain.optional());
const rules = (create) => {
  const o = optional(create);
  return [
    o(body('name').isString().trim().notEmpty().withMessage('Name is required').isLength({ max: 100 })),
    ...(create ? [body('username').isString().trim().matches(/^[a-zA-Z0-9._-]{3,50}$/).withMessage('Username must be 3-50 characters: letters, numbers, . _ -')] : []),
    create
      ? body('password').isString().isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      : body('password').optional({ values: 'falsy' }).isString().isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Enter a valid email address'),
    body('role').optional().isIn(['admin', 'user']).withMessage('Invalid role'),
    body('department').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid department'),
    body('isActive').optional().isBoolean().withMessage('Invalid status').toBoolean(),
    body('allowedMenus').optional().isArray().withMessage('Invalid menu permissions'),
    body('allowedMenus.*').isIn(USER_MENUS).withMessage('Invalid menu option'),
  ];
};
const id = param('id').isMongoId().withMessage('Invalid user id');

router.get('/', c.list);
router.post('/', rules(true), validate, c.create);
router.get('/:id', id, validate, c.get);
router.put('/:id', id, rules(false), validate, c.update);
router.delete('/:id', id, validate, c.remove);

module.exports = router;
