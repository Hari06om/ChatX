import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { findOrCreateConversation, getConversationForUser, listConversations } from '../services/conversationService.js';
import { unreadCounts } from '../services/messageService.js';

export const list = asyncHandler(async (req, res) => {
  const [conversations, unread] = await Promise.all([listConversations(req.user._id), unreadCounts(req.user._id)]);
  ok(res, {
    conversations: conversations.map((c) => ({ ...c, unreadCount: unread[String(c._id)] || 0 })),
  });
});

export const create = asyncHandler(async (req, res) => {
  const conversation = await findOrCreateConversation(req.user._id, req.body.userId);
  ok(res, { conversation }, 201);
});

export const getOne = asyncHandler(async (req, res) => {
  const conversation = await getConversationForUser(req.params.id, req.user._id);
  ok(res, { conversation });
});
