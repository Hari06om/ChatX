import mongoose from 'mongoose';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import ApiError from '../utils/ApiError.js';
import { getConversationForUser } from './conversationService.js';
import { emitToUser, isOnline } from '../sockets/io.js';

const MSG_POPULATE = { path: 'sender', select: 'name profilePicture' };

/** Single entry point for creating messages (REST + Socket.IO). */
export async function createMessage({ senderId, conversationId, content = '', attachment }) {
  const text = String(content || '').trim();
  if (!text && !attachment) throw new ApiError(422, 'Message cannot be empty');
  if (text.length > 5000) throw new ApiError(422, 'Message is too long');

  const convo = await getConversationForUser(conversationId, senderId);
  const receiver = convo.participants.find((p) => String(p._id) !== String(senderId));
  const delivered = isOnline(receiver._id);

  const message = await Message.create({
    sender: senderId,
    receiver: receiver._id,
    conversation: convo._id,
    content: text,
    messageType: attachment ? (attachment.isImage ? 'image' : 'file') : 'text',
    attachment: attachment && { url: attachment.url, name: attachment.name, size: attachment.size, mimeType: attachment.mimeType },
    isDelivered: delivered,
    deliveredAt: delivered ? new Date() : undefined,
  });

  await Conversation.updateOne({ _id: convo._id }, { lastMessage: message._id, updatedAt: new Date() });
  const populated = await message.populate(MSG_POPULATE);
  const payload = populated.toObject();

  emitToUser(receiver._id, 'message:receive', payload);
  emitToUser(senderId, 'message:receive', payload); // sync sender's other tabs
  return payload;
}

export async function getMessages(conversationId, userId, { before, limit = 30 }) {
  await getConversationForUser(conversationId, userId);
  const lim = Math.min(Math.max(Number(limit) || 30, 1), 100);
  const filter = { conversation: conversationId };
  if (before) {
    const d = new Date(before);
    if (Number.isNaN(d.getTime())) throw new ApiError(400, 'Invalid "before" cursor');
    filter.createdAt = { $lt: d };
  }
  const docs = await Message.find(filter).sort({ createdAt: -1 }).limit(lim + 1).populate(MSG_POPULATE).lean();
  const hasMore = docs.length > lim;
  return { messages: docs.slice(0, lim).reverse(), hasMore };
}

/** Marks all unread messages addressed to userId in a conversation as read and notifies senders. */
export async function markConversationRead(conversationId, userId) {
  await getConversationForUser(conversationId, userId);
  const unread = await Message.find({ conversation: conversationId, receiver: userId, isRead: false }).select('_id sender').lean();
  if (!unread.length) return { count: 0 };
  const now = new Date();
  await Message.updateMany(
    { _id: { $in: unread.map((m) => m._id) } },
    { isRead: true, readAt: now, isDelivered: true, deliveredAt: now }
  );
  const senderId = unread[0].sender;
  const payload = { conversationId: String(conversationId), messageIds: unread.map((m) => String(m._id)), readAt: now, readBy: String(userId) };
  emitToUser(senderId, 'message:read', payload);
  emitToUser(userId, 'message:read', payload);
  return { count: unread.length };
}

export async function markMessageRead(messageId, userId) {
  if (!mongoose.isValidObjectId(messageId)) throw new ApiError(400, 'Invalid message id');
  const msg = await Message.findById(messageId);
  if (!msg) throw new ApiError(404, 'Message not found');
  if (String(msg.receiver) !== String(userId)) throw new ApiError(403, 'Only the receiver can mark a message as read');
  // reading a message implies earlier ones in the same conversation were read too
  await Message.updateMany(
    { conversation: msg.conversation, receiver: userId, isRead: false, createdAt: { $lte: msg.createdAt } },
    { isRead: true, readAt: new Date(), isDelivered: true }
  );
  emitToUser(msg.sender, 'message:read', { conversationId: String(msg.conversation), upTo: msg.createdAt, readBy: String(userId) });
  return { id: messageId, isRead: true };
}

/** Called when a user comes online: everything pending for them is now delivered. */
export async function markPendingDelivered(userId) {
  const pending = await Message.find({ receiver: userId, isDelivered: false }).select('_id sender conversation').lean();
  if (!pending.length) return;
  const now = new Date();
  await Message.updateMany({ _id: { $in: pending.map((m) => m._id) } }, { isDelivered: true, deliveredAt: now });
  const bySender = new Map();
  for (const m of pending) {
    const k = String(m.sender);
    if (!bySender.has(k)) bySender.set(k, []);
    bySender.get(k).push(String(m._id));
  }
  for (const [senderId, messageIds] of bySender) emitToUser(senderId, 'message:delivered', { messageIds, deliveredAt: now });
}

export async function unreadCounts(userId) {
  const rows = await Message.aggregate([
    { $match: { receiver: new mongoose.Types.ObjectId(String(userId)), isRead: false } },
    { $group: { _id: '$conversation', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.count]));
}
