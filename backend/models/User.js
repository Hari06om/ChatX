import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    profilePicture: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 160 },
    isVerified: { type: Boolean, default: false },
    // only SHA-256 hashes of one-time tokens are stored; the raw token travels by email
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    passwordChangedAt: Date,
    preferences: {
      theme: { type: String, enum: ['chatx-light', 'chatx-dark', 'system'], default: 'system' },
      notifications: { type: Boolean, default: true },
      sound: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

userSchema.index({ name: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

/** Creates a one-time token; stores its hash + expiry and returns the raw token. */
userSchema.methods.createOneTimeToken = function (kind, ttlMs) {
  const raw = crypto.randomBytes(32).toString('hex');
  const field = kind === 'verify' ? 'emailVerification' : 'passwordReset';
  this[`${field}Token`] = hashToken(raw);
  this[`${field}Expires`] = new Date(Date.now() + ttlMs);
  return raw;
};

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  for (const k of ['emailVerificationToken', 'emailVerificationExpires', 'passwordResetToken', 'passwordResetExpires']) delete obj[k];
  delete obj.__v;
  return obj;
};

export default mongoose.model('User', userSchema);
