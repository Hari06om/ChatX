import { Router } from 'express';
import { body } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { create, getOne, list } from '../controllers/conversationController.js';

const router = Router();
router.use(protect);
router.get('/', list);
router.post('/', body('userId').isMongoId().withMessage('A valid userId is required'), validate, create);
router.get('/:id', getOne);
export default router;
