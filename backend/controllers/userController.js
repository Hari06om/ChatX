import mongoose from 'mongoose';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { removeUploaded } from '../utils/files.js';
import { syncUser } from '../services/streamService.js';
import { sendMailInBackground } from '../services/mailService.js';
import { passwordChangedEmail } from '../services/emailTemplates.js';
import { COOKIE_NAME, cookieOptions, signToken } from '../utils/token.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PUBLIC = 'name email profilePicture bio createdAt';

/** GET /api/users?search=&page=&limit= — paginated user search. */
export const searchUsers = asyncHandler(async (req, res) => {
  const q = String(req.query.search || '').trim().slice(0, 50);
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filter = { _id: { $ne: req.user._id } };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).select(PUBLIC).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  ok(res, { users, page, total, hasMore: page * limit < total });
});

export const getUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid user id');
  const user = await User.findById(req.params.id).select(PUBLIC).lean();
  if (!user) throw new ApiError(404, 'User not found');
  ok(res, { user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  const { name, bio, currentPassword, newPassword, removePicture } = req.body;
  const oldPicture = user.profilePicture;

  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;
  if (newPassword) {
    if (!currentPassword || !(await user.comparePassword(currentPassword))) throw new ApiError(400, 'Current password is incorrect');
    user.password = newPassword;
  }
  if (req.file) user.profilePicture = `/uploads/${req.file.filename}`;
  else if (removePicture === 'true') user.profilePicture = '';

  await user.save();
  if (user.profilePicture !== oldPicture) removeUploaded(oldPicture);
  await syncUser(user); // keep name/avatar in sync for chat and calls
  if (newPassword) {
    sendMailInBackground({ to: user.email, ...passwordChangedEmail({ name: user.name }) });
    res.cookie(COOKIE_NAME, signToken(user._id), cookieOptions()); // older sessions are revoked
  }
  ok(res, { user }, 200, 'Profile updated');
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const allowed = ['theme', 'notifications', 'sound'];
  const set = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)).map(([k, v]) => [`preferences.${k}`, v]));
  const user = await User.findByIdAndUpdate(req.user._id, { $set: set }, { returnDocument: 'after', runValidators: true });
  ok(res, { user });
});
