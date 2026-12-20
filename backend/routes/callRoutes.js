import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCall, getCall, listCalls, updateCall } from '../controllers/callController.js';

const router = Router();
router.use(protect);
const callId = param('streamCallId').matches(/^[a-zA-Z0-9_-]{1,64}$/).withMessage('Invalid call id');

router.get(
  '/',
  query('type').optional().isIn(['audio', 'video']),
  query('status').optional().isIn(['completed', 'missed', 'rejected']),
  query('page').optional().isInt({ min: 1 }),
  validate,
  listCalls
);
router.post(
  '/',
  body('streamCallId').matches(/^[a-zA-Z0-9_-]{1,64}$/).withMessage('Invalid call id'),
  body('callType').isIn(['audio', 'video']),
  body('memberIds').isArray({ min: 1, max: 100 }),
  body('memberIds.*').isMongoId(),
  body('channelCid').optional().isString().isLength({ max: 128 }),
  body('isGroup').optional().isBoolean(),
  validate,
  createCall
);
router.patch('/:streamCallId', callId, body('action').isIn(['join', 'reject', 'end', 'missed']), validate, updateCall);
router.get('/:streamCallId', callId, validate, getCall);
export default router;
