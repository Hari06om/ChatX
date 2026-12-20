import { Router } from 'express';
import { query } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getOne, iceServers, list } from '../controllers/callController.js';

const router = Router();
router.use(protect);
router.get('/ice-servers', iceServers);
router.get(
  '/',
  query('type').optional().isIn(['audio', 'video']),
  query('status').optional().isIn(['completed', 'missed', 'rejected', 'failed']),
  validate,
  list
);
router.get('/:id', getOne);
export default router;
