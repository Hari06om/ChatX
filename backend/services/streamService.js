import crypto from 'crypto';
import { StreamClient } from '@stream-io/node-sdk';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

// Server-side client: holds the secret, never sent to the browser. Covers Chat and Video.
export const stream = new StreamClient(env.streamApiKey, env.streamApiSecret, { timeout: 10000 });

export const absoluteUrl = (url) => (url?.startsWith('/uploads/') ? `${env.serverUrl}${url}` : url || undefined);

/** Mirrors a MongoDB user into Stream (Chat and Video share the same users). */
export async function syncUser(user) {
  await stream.upsertUsers([
    {
      id: String(user._id),
      name: user.name,
      image: absoluteUrl(user.profilePicture),
      custom: { bio: user.bio || '' },
    },
  ]);
}

/** One token authenticates both Stream Chat and Stream Video for this user. */
export function createToken(userId) {
  const validity = 24 * 60 * 60;
  return {
    token: stream.generateUserToken({ user_id: String(userId), validity_in_seconds: validity }),
    expiresAt: Date.now() + validity * 1000,
  };
}

const summary = (res) => ({
  id: res.channel.id,
  cid: res.channel.cid,
  name: res.channel.custom?.name,
  image: res.channel.custom?.image,
  isGroup: Boolean(res.channel.custom?.isGroup),
  adminId: res.channel.custom?.adminId || res.channel.created_by?.id,
  memberIds: res.members.map((m) => m.user_id),
});

export async function createDirectChannel(userId, otherId) {
  // distinct channel: Stream returns the same channel for the same pair of members
  const res = await stream.chat.getOrCreateDistinctChannel({
    type: 'messaging',
    data: { created_by_id: userId, members: [{ user_id: userId }, { user_id: otherId }] },
  });
  return summary(res);
}

export async function createGroupChannel(userId, { name, memberIds, image }) {
  const members = [...new Set([userId, ...memberIds])].map((user_id) => ({ user_id }));
  const channel = stream.chat.channel('messaging', `group-${crypto.randomUUID()}`);
  const res = await channel.getOrCreate({
    data: { created_by_id: userId, members, custom: { name, image: absoluteUrl(image), isGroup: true, adminId: userId } },
  });
  return summary(res);
}

/** Loads a group, checks the caller is a member (and the group admin, if required). */
export async function getGroup(channelId, userId, { requireAdmin = true } = {}) {
  const channel = stream.chat.channel('messaging', channelId);
  let res;
  try {
    res = await channel.getOrCreate({ members: { limit: 100 } });
  } catch {
    throw new ApiError(404, 'Group not found');
  }
  const info = summary(res);
  if (!info.isGroup) throw new ApiError(400, 'This conversation is not a group');
  if (!info.memberIds.includes(userId)) throw new ApiError(403, 'You are not a member of this group');
  if (requireAdmin && info.adminId !== userId) throw new ApiError(403, 'Only the group admin can do that');
  return { channel, info };
}
