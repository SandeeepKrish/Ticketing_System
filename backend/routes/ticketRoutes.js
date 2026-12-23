const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, adminOnly } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { createTicketLimiter, commentLimiter } = require('../middleware/rateLimit');
const { STATUSES, PRIORITIES } = require('../utils/constants');
const c = require('../controllers/ticketController');

router.use(protect);

const id = param('id').isMongoId().withMessage('Invalid ticket id');

router.post('/', createTicketLimiter, upload.array('attachments', 5),
  [
    body('subject').isString().trim().notEmpty().withMessage('Subject is required').isLength({ max: 200 }).withMessage('Subject is too long (max 200)'),
    body('description').isString().trim().notEmpty().withMessage('Description is required').isLength({ max: 5000 }).withMessage('Description is too long (max 5000)'),
    body('department').isMongoId().withMessage('Please select a department'),
    body('priority').isIn(PRIORITIES).withMessage('Please select a valid priority'),
  ],
  validate, c.create);

router.get('/my-tickets', c.myTickets);
router.get('/stats/summary', adminOnly, c.adminStats);
router.get('/stats/my', c.myStats);
router.get('/', adminOnly, c.list);

router.get('/:id', id, validate, c.get);
router.put('/:id', adminOnly, id,
  [
    body('subject').optional().isString().trim().notEmpty().isLength({ max: 200 }).withMessage('Invalid subject'),
    body('description').optional().isString().trim().notEmpty().isLength({ max: 5000 }).withMessage('Invalid description'),
    body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
    body('department').optional().isMongoId().withMessage('Invalid department'),
  ],
  validate, c.update);
router.patch('/:id/status', id,
  [body('status').isIn(STATUSES).withMessage('Invalid status'), body('remarks').optional({ values: 'falsy' }).isString().isLength({ max: 500 }).withMessage('Remarks too long (max 500)')],
  validate, c.updateStatus);
router.patch('/:id/assign', adminOnly, id,
  [body('assignedTo').optional({ values: 'null' }).isMongoId().withMessage('Invalid employee')],
  validate, c.assign);
router.post('/:id/comments', commentLimiter, id,
  [body('message').isString().trim().notEmpty().withMessage('Comment cannot be empty').isLength({ max: 2000 }).withMessage('Comment too long (max 2000)')],
  validate, c.addComment);
router.get('/:id/attachments/:filename', id, validate, c.downloadAttachment);

module.exports = router;
