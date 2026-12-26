const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, adminOnly } = require('../middleware/auth');
const c = require('../controllers/eesbController');

router.use(protect, c.canAccessEesb);

const id = param('id').isMongoId().withMessage('Invalid entry id');
const rules = (create) => [
  create
    ? body('errorProblem').isString().trim().notEmpty().withMessage('Error / Problem is required').isLength({ max: 500 }).withMessage('Error / Problem is too long (max 500)')
    : body('errorProblem').optional().isString().trim().notEmpty().withMessage('Error / Problem is required').isLength({ max: 500 }).withMessage('Error / Problem is too long (max 500)'),
  body('errorCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 100 }).withMessage('Error Code is too long (max 100)'),
  create
    ? body('solution').isString().trim().notEmpty().withMessage('Solution is required').isLength({ max: 5000 }).withMessage('Solution is too long (max 5000)')
    : body('solution').optional().isString().trim().notEmpty().withMessage('Solution is required').isLength({ max: 5000 }).withMessage('Solution is too long (max 5000)'),
];

router.get('/', c.list);
router.post('/', rules(true), validate, c.create);
router.put('/:id', id, rules(false), validate, c.update);
router.delete('/:id', adminOnly, id, validate, c.remove);

module.exports = router;
