import mongoose from 'mongoose';
import Call from '../models/Call.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';

const POP = [
  { path: 'createdBy', select: 'name profilePicture' },
  { path: 'members', select: 'name profilePicture' },
];
const FINAL = ['completed', 'missed', 'rejected'];

async function findOwnCall(streamCallId, userId) {
  const call = await Call.findOne({ streamCallId });
  if (!call) throw new ApiError(404, 'Call not found');
  if (!call.members.some((m) => String(m) === String(userId))) throw new ApiError(403, 'You are not part of this call');
  return call;
}

/** POST /api/calls — the caller records a call it has just started in Stream Video. */
export const createCall = asyncHandler(async (req, res) => {
  const { streamCallId, callType, memberIds, channelCid, isGroup } = req.body;
  const ids = [...new Set([String(req.user._id), ...memberIds.map(String)])];
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw new ApiError(400, 'Invalid member id');
  if ((await User.countDocuments({ _id: { $in: ids } })) !== ids.length) throw new ApiError(404, 'Unknown call member');
  const call = await Call.create({ streamCallId, callType, members: ids, channelCid, isGroup: Boolean(isGroup), createdBy: req.user._id });
  ok(res, { call }, 201);
});

/** PATCH /api/calls/:streamCallId — { action: join | reject | end | missed } */
export const updateCall = asyncHandler(async (req, res) => {
  const call = await findOwnCall(req.params.streamCallId, req.user._id);
  const now = new Date();
  const { action } = req.body;

  if (action === 'join') {
    if (!call.joinedBy.some((id) => String(id) === String(req.user._id))) call.joinedBy.push(req.user._id);
    if (call.status === 'ringing' && String(call.createdBy) !== String(req.user._id)) {
      call.status = 'ongoing';
      call.startedAt = now;
    }
  } else if (action === 'reject') {
    if (call.status === 'ringing' && !call.isGroup) Object.assign(call, { status: 'rejected', endedAt: now });
  } else if (action === 'missed') {
    if (call.status === 'ringing') Object.assign(call, { status: 'missed', endedAt: now });
  } else if (action === 'end' && !FINAL.includes(call.status)) {
    call.endedAt = now;
    if (call.startedAt) {
      call.status = 'completed';
      call.duration = Math.round((now - call.startedAt) / 1000);
    } else call.status = 'missed';
  }
  await call.save();
  ok(res, { call });
});

export const listCalls = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filter = { members: req.user._id, status: { $in: FINAL } };
  if (req.query.type) filter.callType = req.query.type;
  if (req.query.status) filter.status = req.query.status;
  const [calls, total] = await Promise.all([
    Call.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate(POP).lean(),
    Call.countDocuments(filter),
  ]);
  ok(res, { calls, total, page, hasMore: page * limit < total });
});

export const getCall = asyncHandler(async (req, res) => {
  const call = await findOwnCall(req.params.streamCallId, req.user._id);
  ok(res, { call: await call.populate(POP) });
});
