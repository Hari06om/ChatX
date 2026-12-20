import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { env } from '../config/env.js';
import { createToken, syncUser } from '../services/streamService.js';

/** Stream Chat and Stream Video accept the same user token, signed here with the secret. */
const issue = asyncHandler(async (req, res) => {
  await syncUser(req.user);
  ok(res, { apiKey: env.streamApiKey, userId: String(req.user._id), ...createToken(req.user._id) });
});

export const chatToken = issue;
export const videoToken = issue;
