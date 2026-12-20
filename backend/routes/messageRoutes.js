import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { attachmentUpload } from '../middleware/upload.js';
import { list, markAllRead, markRead, send } from '../controllers/messageController.js';

const router = Router();
router.use(protect);

router.post(
  '/',
  attachmentUpload.single('attachment'),
  body('conversationId').isMongoId().withMessage('A valid conversationId is required'),
  body('content').optional().isString().isLength({ max: 5000 }),
  validate,
  send
);
router.put('/:id/read', param('id').isMongoId(), validate, markRead);
router.put('/conversation/:conversationId/read', param('conversationId').isMongoId(), validate, markAllRead);
router.get(
  '/:conversationId',
  param('conversationId').isMongoId().withMessage('Invalid conversation id'),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('before').optional().isISO8601(),
  validate,
  list
);
export default router;
