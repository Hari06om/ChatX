import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { COOKIE_NAME, cookieOptions, signToken } from '../utils/token.js';
import { removeUploaded } from '../utils/files.js';

const sendSession = (res, user, status = 200) => {
  res.cookie(COOKIE_NAME, signToken(user._id), cookieOptions());
  return ok(res, { user }, status);
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email: email.toLowerCase() })) {
    if (req.file) removeUploaded(`/uploads/${req.file.filename}`);
    throw new ApiError(409, 'Email is already registered');
  }
  const user = await User.create({
    name,
    email,
    password,
    profilePicture: req.file ? `/uploads/${req.file.filename}` : '',
  });
  sendSession(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  sendSession(res, user);
});

export const logout = asyncHandler(async (_req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
  ok(res, null, 200, 'Logged out');
});

export const me = asyncHandler(async (req, res) => ok(res, { user: req.user }));
