import User, { hashToken } from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { env } from '../config/env.js';
import { COOKIE_NAME, cookieOptions, signToken } from '../utils/token.js';
import { sendMailInBackground } from '../services/mailService.js';
import { passwordChangedEmail, passwordResetEmail, verificationEmail, welcomeEmail } from '../services/emailTemplates.js';

const VERIFY_TTL = 24 * 60 * 60 * 1000;
const RESET_TTL = 30 * 60 * 1000;
const appUrl = (path, token) => `${env.clientUrls[0]}${path}?token=${token}`;

/** Called after registration: one email that welcomes the user and carries the verification link. */
export async function sendWelcome(user) {
  const token = user.createOneTimeToken('verify', VERIFY_TTL);
  await user.save({ validateBeforeSave: false });
  sendMailInBackground({ to: user.email, ...welcomeEmail({ name: user.name, verifyUrl: appUrl('/verify-email', token) }) });
}

export const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.isVerified) return ok(res, { alreadyVerified: true }, 200, 'Your email is already verified');
  const token = user.createOneTimeToken('verify', VERIFY_TTL);
  await user.save({ validateBeforeSave: false });
  sendMailInBackground({ to: user.email, ...verificationEmail({ name: user.name, verifyUrl: appUrl('/verify-email', token) }) });
  ok(res, null, 200, `Verification email sent to ${user.email}`);
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    emailVerificationToken: hashToken(req.body.token),
    emailVerificationExpires: { $gt: new Date() },
  });
  if (!user) throw new ApiError(400, 'This verification link is invalid or has expired');
  user.isVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });
  ok(res, { user }, 200, 'Email verified');
});

/** Always answers the same way so the endpoint can't be used to discover registered emails. */
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (user) {
    const token = user.createOneTimeToken('reset', RESET_TTL);
    await user.save({ validateBeforeSave: false });
    sendMailInBackground({ to: user.email, ...passwordResetEmail({ name: user.name, resetUrl: appUrl('/reset-password', token) }) });
  }
  ok(res, null, 200, 'If an account exists for that email, a reset link is on its way');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    passwordResetToken: hashToken(req.body.token),
    passwordResetExpires: { $gt: new Date() },
  });
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired');
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.isVerified = true; // they proved they control the inbox
  await user.save();
  sendMailInBackground({ to: user.email, ...passwordChangedEmail({ name: user.name }) });
  // old sessions are now invalid; start a fresh one
  res.cookie(COOKIE_NAME, signToken(user._id), cookieOptions());
  ok(res, { user }, 200, 'Password updated');
});
