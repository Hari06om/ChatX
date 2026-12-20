import { Router } from 'express';
import { body, query } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { imageUpload } from '../middleware/upload.js';
import { getUser, searchUsers, updatePreferences, updateProfile } from '../controllers/userController.js';

const router = Router();
router.use(protect);

router.get(
  '/',
  query('search').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  validate,
  searchUsers
);
router.put(
  '/preferences',
  body('theme').optional().isIn(['chatx-light', 'chatx-dark', 'system']),
  body(['notifications', 'sound']).optional().isBoolean(),
  validate,
  updatePreferences
);
router.put(
  '/profile',
  imageUpload.single('profilePicture'),
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),
  body('bio').optional().trim().isLength({ max: 160 }).withMessage('Bio must be at most 160 characters'),
  body('newPassword').optional({ values: 'falsy' }).isLength({ min: 6, max: 128 }).withMessage('New password must be at least 6 characters'),
  validate,
  updateProfile
);
router.get('/:id', getUser);

export default router;
