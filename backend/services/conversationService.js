import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

const populate = (q) =>
  q.populate('participants', 'name email profilePicture status lastSeen bio').populate({
    path: 'lastMessage',
    select: 'content messageType sender receiver isRead isDelivered createdAt attachment.name',
  });

export async function findOrCreateConversation(userId, otherId) {
  if (!mongoose.isValidObjectId(otherId)) throw new ApiError(400, 'Invalid user id');
  if (String(userId) === String(otherId)) throw new ApiError(400, 'You cannot start a conversation with yourself');
  const other = await User.exists({ _id: otherId });
  if (!other) throw new ApiError(404, 'User not found');

  let convo = await Conversation.findOne({ participants: { $all: [userId, otherId], $size: 2 } });
  if (!convo) convo = await Conversation.create({ participants: [userId, otherId] });
  return populate(Conversation.findById(convo._id));
}

/** Returns the conversation if the user is a participant, otherwise throws 404/403. */
export async function getConversationForUser(conversationId, userId) {
  if (!mongoose.isValidObjectId(conversationId)) throw new ApiError(400, 'Invalid conversation id');
  const convo = await populate(Conversation.findById(conversationId));
  if (!convo) throw new ApiError(404, 'Conversation not found');
  if (!convo.participants.some((p) => String(p._id) === String(userId)))
    throw new ApiError(403, 'You are not a participant in this conversation');
  return convo;
}

export const listConversations = (userId) =>
  populate(Conversation.find({ participants: userId }).sort({ updatedAt: -1 })).lean();
