import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { body } from 'express-validator';
import { register, login, logout, me } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { avatarUpload } from '../middleware/upload.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again in 15 minutes' },
});

const email = body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false });

router.post(
  '/register',
  authLimiter,
  avatarUpload.single('profilePicture'),
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),
  email,
  body('password').isLength({ min: 6, max: 128 }).withMessage('Password must be at least 6 characters'),
  validate,
  register
);
router.post('/login', authLimiter, email, body('password').notEmpty().withMessage('Password is required'), validate, login);
router.post('/logout', logout);
router.get('/me', protect, me);

export default router;
