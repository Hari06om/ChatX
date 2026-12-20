import { Router } from 'express';
import { body, param } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { imageUpload } from '../middleware/upload.js';
import { addMembers, createDirect, createGroup, leaveGroup, removeMember, updateGroup } from '../controllers/conversationController.js';

const router = Router();
router.use(protect);

const groupId = param('id').matches(/^group-[0-9a-f-]{36}$/).withMessage('Invalid group id');
const groupName = (opt) => {
  const chain = body('name').trim();
  return (opt ? chain.optional({ values: 'falsy' }) : chain).isLength({ min: 1, max: 60 }).withMessage('Group name must be 1–60 characters');
};

router.post('/direct', body('userId').isMongoId().withMessage('A valid userId is required'), validate, createDirect);
router.post(
  '/group',
  imageUpload.single('image'),
  groupName(false),
  body('memberIds').isJSON().withMessage('memberIds must be a JSON array'),
  validate,
  createGroup
);
router.patch('/group/:id', imageUpload.single('image'), groupId, groupName(true), validate, updateGroup);
router.post(
  '/group/:id/members',
  groupId,
  body('userIds').isArray({ min: 1, max: 50 }).withMessage('userIds must be a non-empty array'),
  body('userIds.*').isMongoId(),
  validate,
  addMembers
);
router.delete('/group/:id/members/:userId', groupId, param('userId').isMongoId(), validate, removeMember);
router.post('/group/:id/leave', groupId, validate, leaveGroup);

export default router;
