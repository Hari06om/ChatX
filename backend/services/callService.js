import mongoose from 'mongoose';
import Call from '../models/Call.js';
import ApiError from '../utils/ApiError.js';

const POP = [
  { path: 'caller', select: 'name profilePicture' },
  { path: 'receiver', select: 'name profilePicture' },
];

export const createCall = (callerId, receiverId, callType) => Call.create({ caller: callerId, receiver: receiverId, callType });

export async function finalizeCall(callId, status) {
  const call = await Call.findById(callId);
  if (!call || ['completed', 'missed', 'rejected', 'failed'].includes(call.status)) return call;
  call.endedAt = new Date();
  if (status === 'ended') {
    if (call.startedAt) {
      call.status = 'completed';
      call.duration = Math.round((call.endedAt - call.startedAt) / 1000);
    } else call.status = 'missed';
  } else call.status = status;
  await call.save();
  return call.populate(POP);
}

export const markCallStarted = (callId) => Call.findByIdAndUpdate(callId, { status: 'ongoing', startedAt: new Date() }, { returnDocument: 'after' });

export async function listCalls(userId, { page = 1, limit = 30, type, status }) {
  const lim = Math.min(Number(limit) || 30, 100);
  const filter = { $or: [{ caller: userId }, { receiver: userId }], status: { $nin: ['ringing', 'ongoing'] } };
  if (type) filter.callType = type;
  if (status) filter.status = status;
  const [calls, total] = await Promise.all([
    Call.find(filter).sort({ createdAt: -1 }).skip((Math.max(Number(page), 1) - 1) * lim).limit(lim).populate(POP).lean(),
    Call.countDocuments(filter),
  ]);
  return { calls, total, page: Number(page), pages: Math.ceil(total / lim) };
}

export async function getCallForUser(id, userId) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid call id');
  const call = await Call.findById(id).populate(POP).lean();
  if (!call) throw new ApiError(404, 'Call not found');
  if (![String(call.caller._id), String(call.receiver._id)].includes(String(userId)))
    throw new ApiError(403, 'You do not have access to this call');
  return call;
}
