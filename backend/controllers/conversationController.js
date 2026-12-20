import mongoose from 'mongoose';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { absoluteUrl, createDirectChannel, createGroupChannel, getGroup, stream, syncUser } from '../services/streamService.js';

const me = (req) => String(req.user._id);

/** Ensures every id is a real ChatX user and is mirrored in Stream. */
async function ensureUsers(ids) {
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw new ApiError(400, 'Invalid user id');
  const users = await User.find({ _id: { $in: ids } });
  if (users.length !== new Set(ids).size) throw new ApiError(404, 'One or more users were not found');
  await Promise.all(users.map(syncUser));
}

export const createDirect = asyncHandler(async (req, res) => {
  const { userId } = req.body;
  if (userId === me(req)) throw new ApiError(400, 'You cannot message yourself');
  await ensureUsers([userId]);
  ok(res, { channel: await createDirectChannel(me(req), userId) }, 201);
});

export const createGroup = asyncHandler(async (req, res) => {
  let ids;
  try {
    ids = JSON.parse(req.body.memberIds || '[]');
  } catch {
    throw new ApiError(422, 'memberIds must be a JSON array');
  }
  const memberIds = [...new Set(ids.map(String))].filter((id) => id !== me(req));
  if (memberIds.length < 2) throw new ApiError(422, 'Pick at least 2 people for a group');
  if (memberIds.length > 99) throw new ApiError(422, 'Groups can have at most 100 members');
  await ensureUsers(memberIds);
  const image = req.file ? `/uploads/${req.file.filename}` : undefined;
  ok(res, { channel: await createGroupChannel(me(req), { name: req.body.name, memberIds, image }) }, 201);
});

export const updateGroup = asyncHandler(async (req, res) => {
  const { channel } = await getGroup(req.params.id, me(req));
  const set = {};
  if (req.body.name) set.name = req.body.name;
  if (req.file) set.image = absoluteUrl(`/uploads/${req.file.filename}`);
  if (!Object.keys(set).length) throw new ApiError(422, 'Nothing to update');
  await channel.updateChannelPartial({ set, user_id: me(req) });
  ok(res, { updated: Object.keys(set) });
});

const systemMessage = (req, text) => ({ text, user_id: me(req) });

export const addMembers = asyncHandler(async (req, res) => {
  const { channel, info } = await getGroup(req.params.id, me(req));
  const ids = [...new Set(req.body.userIds.map(String))].filter((id) => !info.memberIds.includes(id));
  if (!ids.length) throw new ApiError(422, 'Those people are already in the group');
  if (info.memberIds.length + ids.length > 100) throw new ApiError(422, 'Groups can have at most 100 members');
  await ensureUsers(ids);
  const names = (await User.find({ _id: { $in: ids } }).select('name').lean()).map((u) => u.name);
  await channel.update({ add_members: ids.map((user_id) => ({ user_id })), message: systemMessage(req, `${req.user.name} added ${names.join(', ')}`) });
  ok(res, { added: ids });
});

export const removeMember = asyncHandler(async (req, res) => {
  const target = req.params.userId;
  const { channel, info } = await getGroup(req.params.id, me(req));
  if (target === me(req)) throw new ApiError(400, 'Use “leave group” to remove yourself');
  if (!info.memberIds.includes(target)) throw new ApiError(404, 'That person is not in this group');
  const removed = await User.findById(target).select('name').lean();
  await channel.update({ remove_members: [target], message: systemMessage(req, `${req.user.name} removed ${removed?.name || 'a member'}`) });
  ok(res, { removed: target });
});

export const leaveGroup = asyncHandler(async (req, res) => {
  const { channel, info } = await getGroup(req.params.id, me(req), { requireAdmin: false });
  const remaining = info.memberIds.filter((id) => id !== me(req));
  if (!remaining.length) {
    await stream.chat.deleteChannel({ type: 'messaging', id: req.params.id, hard_delete: true }).catch(() => channel.delete());
    return ok(res, { left: true, deleted: true });
  }
  await channel.update({ remove_members: [me(req)], message: systemMessage(req, `${req.user.name} left the group`) });
  // hand admin rights to the next member so the group stays manageable
  if (info.adminId === me(req)) await channel.updateChannelPartial({ set: { adminId: remaining[0] } });
  ok(res, { left: true });
});
