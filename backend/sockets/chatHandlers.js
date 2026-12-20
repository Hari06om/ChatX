import { createMessage, markConversationRead, markPendingDelivered } from '../services/messageService.js';
import { getConversationForUser } from '../services/conversationService.js';
import { emitToUser } from './io.js';

const reply = (ack, payload) => typeof ack === 'function' && ack(payload);

export function registerChatHandlers(_io, socket) {
  const userId = socket.data.user._id;

  markPendingDelivered(userId).catch((e) => console.error('deliver error', e));

  /** Verifies participation once per conversation and returns the other participant id. */
  async function otherParticipant(conversationId) {
    const cache = socket.data.conversations;
    if (cache.has(conversationId)) return cache.get(conversationId);
    const convo = await getConversationForUser(conversationId, userId);
    const other = String(convo.participants.find((p) => String(p._id) !== userId)._id);
    cache.set(conversationId, other);
    return other;
  }
  socket.data.conversations = new Map();

  socket.on('message:send', async ({ conversationId, content, tempId } = {}, ack) => {
    try {
      const message = await createMessage({ senderId: userId, conversationId, content });
      reply(ack, { ok: true, message, tempId });
    } catch (err) {
      reply(ack, { ok: false, error: err.message, tempId });
    }
  });

  socket.on('message:read', async ({ conversationId } = {}, ack) => {
    try {
      reply(ack, { ok: true, ...(await markConversationRead(conversationId, userId)) });
    } catch (err) {
      reply(ack, { ok: false, error: err.message });
    }
  });

  for (const evt of ['typing:start', 'typing:stop']) {
    socket.on(evt, async ({ conversationId } = {}) => {
      try {
        const other = await otherParticipant(String(conversationId));
        emitToUser(other, evt, { conversationId: String(conversationId), userId });
      } catch {
        /* unauthorized or invalid conversation: ignore silently */
      }
    });
  }
}
