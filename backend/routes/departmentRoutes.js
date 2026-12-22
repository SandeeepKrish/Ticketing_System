const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, adminOnly } = require('../middleware/auth');
const c = require('../controllers/departmentController');

router.use(protect);

const fields = (create) => [
  create ? body('name').isString().trim().notEmpty().withMessage('Department name is required').isLength({ max: 80 })
         : body('name').optional().isString().trim().notEmpty().withMessage('Department name is required').isLength({ max: 80 }),
  body('code').optional({ values: 'falsy' }).isString().isLength({ max: 10 }).withMessage('Code can be at most 10 characters'),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 300 }).withMessage('Description can be at most 300 characters'),
  body('isActive').optional().isBoolean().withMessage('Invalid status').toBoolean(),
];
const id = param('id').isMongoId().withMessage('Invalid department id');

router.get('/', c.list); // any logged-in user (needed for the ticket form); non-admins only see active ones
router.post('/', adminOnly, fields(true), validate, c.create);
router.put('/:id', adminOnly, id, fields(false), validate, c.update);
router.delete('/:id', adminOnly, id, validate, c.remove);

module.exports = router;
