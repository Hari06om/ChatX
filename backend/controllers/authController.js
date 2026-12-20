import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { COOKIE_NAME, cookieOptions, signToken } from '../utils/token.js';
import { removeUploaded } from '../utils/files.js';
import { syncUser } from '../services/streamService.js';
import { sendWelcome } from './accountEmailController.js';

const sendSession = (res, user, status = 200) => {
  res.cookie(COOKIE_NAME, signToken(user._id), cookieOptions());
  return ok(res, { user }, status);
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const picture = req.file && `/uploads/${req.file.filename}`;
  if (await User.exists({ email: email.toLowerCase() })) {
    removeUploaded(picture);
    throw new ApiError(409, 'Email is already registered');
  }
  const user = await User.create({ name, email, password, profilePicture: picture || '' });
  try {
    await syncUser(user);
  } catch (err) {
    // keep MongoDB and Stream consistent: undo the account if Stream rejects it
    await User.deleteOne({ _id: user._id });
    removeUploaded(picture);
    throw new ApiError(502, `Could not create chat profile: ${err.message}`);
  }
  await sendWelcome(user).catch((e) => console.error('[mail] welcome email failed:', e.message));
  sendSession(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  await syncUser(user).catch((e) => console.warn('Stream sync failed on login:', e.message));
  sendSession(res, user);
});

export const logout = asyncHandler(async (_req, res) => {
  const { maxAge, ...opts } = cookieOptions(); // eslint-disable-line no-unused-vars
  res.clearCookie(COOKIE_NAME, opts);
  ok(res, null, 200, 'Logged out');
});

export const me = asyncHandler(async (req, res) => ok(res, { user: req.user }));
