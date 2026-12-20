import mongoose from 'mongoose';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { removeUploaded } from '../utils/files.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PUBLIC = 'name email profilePicture status lastSeen bio';

export const searchUsers = asyncHandler(async (req, res) => {
  const q = String(req.query.search || '').trim().slice(0, 50);
  const filter = { _id: { $ne: req.user._id } };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await User.find(filter).select(PUBLIC).sort({ status: -1, name: 1 }).limit(50).lean();
  ok(res, { users });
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

  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;

  if (newPassword) {
    if (!currentPassword || !(await user.comparePassword(currentPassword)))
      throw new ApiError(400, 'Current password is incorrect');
    user.password = newPassword;
  }

  if (req.file) {
    removeUploaded(user.profilePicture);
    user.profilePicture = `/uploads/${req.file.filename}`;
  } else if (removePicture === 'true') {
    removeUploaded(user.profilePicture);
    user.profilePicture = '';
  }

  await user.save();
  ok(res, { user }, 200, 'Profile updated');
});
