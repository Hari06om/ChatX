import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { chatToken, videoToken } from '../controllers/streamController.js';

const router = Router();
router.use(protect);
router.get('/chat-token', chatToken);
router.get('/video-token', videoToken);
export default router;
