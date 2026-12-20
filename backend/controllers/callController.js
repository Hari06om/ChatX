import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { getCallForUser, listCalls } from '../services/callService.js';
import { env } from '../config/env.js';

export const list = asyncHandler(async (req, res) => ok(res, await listCalls(req.user._id, req.query)));
export const getOne = asyncHandler(async (req, res) => ok(res, { call: await getCallForUser(req.params.id, req.user._id) }));

/** ICE servers for WebRTC. TURN credentials are only handed to authenticated users. */
export const iceServers = asyncHandler(async (_req, res) => {
  const servers = [{ urls: env.stunUrl }];
  if (env.turnUrl) servers.push({ urls: env.turnUrl, username: env.turnUsername, credential: env.turnPassword });
  ok(res, { iceServers: servers, turnConfigured: Boolean(env.turnUrl) });
});
