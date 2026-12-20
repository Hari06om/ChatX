import { useCallback, useEffect, useRef, useState } from 'react';
import { messageApi } from '../services/api';
import { useSocket, useSocketEvent } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

const PAGE = 30;

/** Message history + real-time updates for one conversation. */
export default function useMessages(conversationId) {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(null);
  const convRef = useRef(conversationId);
  convRef.current = conversationId;

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    setMessages([]);
    try {
      const d = await messageApi.list(conversationId, { limit: PAGE });
      if (convRef.current !== conversationId) return;
      setMessages(d.messages);
      setHasMore(d.hasMore);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || !messages.length) return;
    setLoadingMore(true);
    try {
      const d = await messageApi.list(conversationId, { limit: PAGE, before: messages[0].createdAt });
      setMessages((m) => [...d.messages, ...m]);
      setHasMore(d.hasMore);
    } catch { /* keep current page */ } finally {
      setLoadingMore(false);
    }
  }, [conversationId, messages, hasMore, loadingMore]);

  useSocketEvent(
    'message:receive',
    useCallback(
      (msg) => {
        if (msg.conversation !== convRef.current) return;
        setMessages((list) => (list.some((m) => m._id === msg._id) ? list : [...list, msg]));
      },
      []
    )
  );

  useSocketEvent(
    'message:read',
    useCallback(
      ({ conversationId: cid, messageIds, upTo, readBy }) => {
        if (cid !== convRef.current) return;
        const ids = messageIds && new Set(messageIds);
        // readBy me -> my incoming messages were read (e.g. in another tab); otherwise my outgoing ones
        const affects = (m) => (readBy === user._id ? m.sender?._id !== user._id : m.sender?._id === user._id);
        setMessages((list) =>
          list.map((m) => (affects(m) && !m.isRead && (ids ? ids.has(m._id) : new Date(m.createdAt) <= new Date(upTo)) ? { ...m, isRead: true, isDelivered: true } : m))
        );
      },
      [user._id]
    )
  );

  useSocketEvent(
    'message:delivered',
    useCallback(({ messageIds }) => {
      const ids = new Set(messageIds);
      setMessages((list) => list.map((m) => (ids.has(m._id) ? { ...m, isDelivered: true } : m)));
    }, [])
  );

  /** Optimistic text send over the socket. */
  const sendText = useCallback(
    async (content) => {
      const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const optimistic = {
        _id: tempId, tempId, conversation: conversationId, content, messageType: 'text', pending: true,
        sender: { _id: user._id, name: user.name, profilePicture: user.profilePicture }, createdAt: new Date().toISOString(),
      };
      setMessages((m) => [...m, optimistic]);
      const res = socket?.connected
        ? await socket.timeout(10000).emitWithAck('message:send', { conversationId, content, tempId }).catch(() => ({ ok: false, error: 'Timed out' }))
        : { ok: false, error: 'You are offline' };
      setMessages((list) => {
        if (!res.ok) return list.map((m) => (m._id === tempId ? { ...m, pending: false, failed: true, error: res.error } : m));
        const withoutTemp = list.filter((m) => m._id !== tempId);
        return withoutTemp.some((m) => m._id === res.message._id) ? withoutTemp : [...withoutTemp, res.message];
      });
      return res;
    },
    [socket, conversationId, user]
  );

  /** Attachment send over REST (multipart). */
  const sendFile = useCallback(
    async (file, caption, onProgress) => {
      const fd = new FormData();
      fd.append('conversationId', conversationId);
      fd.append('attachment', file);
      if (caption) fd.append('content', caption);
      const { message } = await messageApi.send(fd, (e) => onProgress?.(Math.round((e.loaded / (e.total || 1)) * 100)));
      setMessages((list) => (list.some((m) => m._id === message._id) ? list : [...list, message]));
      return message;
    },
    [conversationId]
  );

  const retry = useCallback(
    (msg) => {
      setMessages((list) => list.filter((m) => m._id !== msg._id));
      return sendText(msg.content);
    },
    [sendText]
  );

  const discard = useCallback((msg) => setMessages((list) => list.filter((m) => m._id !== msg._id)), []);

  return { messages, loading, loadingMore, hasMore, error, loadMore, sendText, sendFile, retry, discard, reload: loadInitial };
}
