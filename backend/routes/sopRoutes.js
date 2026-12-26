const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, adminOnly } = require('../middleware/auth');
const { sopUpload, removeSopFile } = require('../middleware/sopUpload');
const { SOP_COLORS } = require('../utils/constants');
const c = require('../controllers/sopController');

router.use(protect, c.canAccessSop);

const id = param('id').isMongoId().withMessage('Invalid SOP box id');
const docId = param('docId').isMongoId().withMessage('Invalid SOP document id');

const catRules = (create) => [
  create
    ? body('name').isString().trim().notEmpty().withMessage('SOP box name is required').isLength({ max: 80 }).withMessage('Name too long (max 80)')
    : body('name').optional().isString().trim().notEmpty().withMessage('SOP box name is required').isLength({ max: 80 }).withMessage('Name too long (max 80)'),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 300 }).withMessage('Description too long (max 300)'),
  body('color').optional().isIn(SOP_COLORS).withMessage('Invalid color'),
  body('isActive').optional().isBoolean().withMessage('Invalid status').toBoolean(),
];

const validateSopUpload = (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  removeSopFile(req.file);
  res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
};

router.get('/categories', c.listCategories);
router.post('/categories', adminOnly, catRules(true), validate, c.createCategory);
router.put('/categories/:id', adminOnly, id, catRules(false), validate, c.updateCategory);
router.delete('/categories/:id', adminOnly, id, validate, c.deleteCategory);

router.get('/categories/:id/documents', id, validate, c.listDocuments);
router.post(
  '/categories/:id/documents',
  adminOnly,
  id,
  validate,
  sopUpload.single('file'),
  [
    body('title').isString().trim().notEmpty().withMessage('SOP title is required').isLength({ max: 160 }).withMessage('Title too long (max 160)'),
    body('version').optional({ values: 'falsy' }).isString().isLength({ max: 20 }).withMessage('Version too long (max 20)'),
    body('description').optional({ values: 'falsy' }).isString().isLength({ max: 500 }).withMessage('Description too long (max 500)'),
  ],
  validateSopUpload,
  c.uploadDocument
);

router.get('/documents/:docId', docId, validate, c.getDocument);
router.get('/documents/:docId/file', docId, validate, c.serveDocument);
router.delete('/documents/:docId', adminOnly, docId, validate, c.deleteDocument);

module.exports = router;
