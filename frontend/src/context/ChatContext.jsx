import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { conversationApi } from '../services/api';
import { useAuth } from './AuthContext';
import { useSocket, useSocketEvent } from './SocketContext';
import { useSettings } from './SettingsContext';
import { useToast } from './ToastContext';
import { messagePreview, assetUrl } from '../utils/format';
import { playMessageSound } from '../utils/sound';

const ChatContext = createContext(null);
const sortByActivity = (list) => [...list].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

export function ChatProvider({ children }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [typing, setTyping] = useState({}); // conversationId -> true
  const [activeId, setActiveId] = useState(null);
  const activeRef = useRef(null);
  activeRef.current = activeId;
  const typingTimers = useRef({});

  const load = useCallback(async () => {
    setError(null);
    try {
      const { conversations } = await conversationApi.list();
      setConversations(conversations);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  // refresh after a reconnect so nothing missed while offline is lost
  useEffect(() => {
    if (!socket) return;
    const onReconnect = () => load();
    socket.io.on('reconnect', onReconnect);
    return () => socket.io.off('reconnect', onReconnect);
  }, [socket, load]);

  const otherParticipant = useCallback(
    (convo) => convo?.participants?.find((p) => p._id !== user?._id) || convo?.participants?.[0],
    [user?._id]
  );

  const upsertConversation = useCallback((convo) => {
    setConversations((list) => sortByActivity([convo, ...list.filter((c) => c._id !== convo._id)]));
  }, []);

  const notify = useCallback(
    (message, convo) => {
      if (settings.sound) playMessageSound();
      const name = message.sender?.name || 'New message';
      const body = settings.showPreviews ? messagePreview(message) : 'New message';
      if (document.hidden && settings.desktopNotifications && 'Notification' in window && Notification.permission === 'granted') {
        const n = new Notification(name, { body, icon: assetUrl(message.sender?.profilePicture) || '/favicon.svg', tag: message.conversation });
        n.onclick = () => { window.focus(); navigate(`/chat/${message.conversation}`); n.close(); };
      } else if (!document.hidden) {
        toast.info(body, { title: name, onClick: () => navigate(`/chat/${convo?._id || message.conversation}`) });
      }
    },
    [settings, toast, navigate]
  );

  const onMessage = useCallback(
    async (message) => {
      const isMine = message.sender?._id === user?._id;
      const isActive = activeRef.current === message.conversation && !document.hidden;
      let found = false;
      setConversations((list) => {
        const idx = list.findIndex((c) => c._id === message.conversation);
        if (idx === -1) return list;
        found = true;
        const c = list[idx];
        const updated = {
          ...c,
          lastMessage: message,
          updatedAt: message.createdAt,
          unreadCount: !isMine && !isActive ? (c.unreadCount || 0) + 1 : c.unreadCount || 0,
        };
        return sortByActivity([updated, ...list.filter((_, i) => i !== idx)]);
      });
      // clear the typing indicator once the message lands
      setTyping((t) => ({ ...t, [message.conversation]: false }));
      if (!found) {
        try {
          const { conversation } = await conversationApi.get(message.conversation);
          upsertConversation({ ...conversation, lastMessage: message, unreadCount: isMine || isActive ? 0 : 1 });
        } catch { /* ignore */ }
      }
      if (!isMine && !isActive) notify(message);
    },
    [user?._id, notify, upsertConversation]
  );
  useSocketEvent('message:receive', onMessage);

  const onRead = useCallback(
    ({ conversationId, readBy }) => {
      setConversations((list) =>
        list.map((c) => {
          if (c._id !== conversationId) return c;
          if (readBy === user?._id) return { ...c, unreadCount: 0 };
          return c.lastMessage ? { ...c, lastMessage: { ...c.lastMessage, isRead: true, isDelivered: true } } : c;
        })
      );
    },
    [user?._id]
  );
  useSocketEvent('message:read', onRead);

  const onDelivered = useCallback(({ messageIds }) => {
    const ids = new Set(messageIds);
    setConversations((list) =>
      list.map((c) => (c.lastMessage && ids.has(c.lastMessage._id) ? { ...c, lastMessage: { ...c.lastMessage, isDelivered: true } } : c))
    );
  }, []);
  useSocketEvent('message:delivered', onDelivered);

  const onTypingStart = useCallback(({ conversationId }) => {
    setTyping((t) => ({ ...t, [conversationId]: true }));
    clearTimeout(typingTimers.current[conversationId]);
    // safety net if typing:stop never arrives
    typingTimers.current[conversationId] = setTimeout(() => setTyping((t) => ({ ...t, [conversationId]: false })), 6000);
  }, []);
  const onTypingStop = useCallback(({ conversationId }) => setTyping((t) => ({ ...t, [conversationId]: false })), []);
  useSocketEvent('typing:start', onTypingStart);
  useSocketEvent('typing:stop', onTypingStop);

  const markRead = useCallback(
    (conversationId) => {
      setConversations((list) =>
        list.some((c) => c._id === conversationId && c.unreadCount) ? list.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c)) : list
      );
      socket?.emit('message:read', { conversationId });
    },
    [socket]
  );

  const openChatWith = useCallback(
    async (userId) => {
      try {
        const { conversation } = await conversationApi.create(userId);
        setConversations((list) => (list.some((c) => c._id === conversation._id) ? list : sortByActivity([{ ...conversation, unreadCount: 0 }, ...list])));
        navigate(`/chat/${conversation._id}`);
        return conversation;
      } catch (e) {
        toast.error(e.message);
      }
    },
    [navigate, toast]
  );

  const totalUnread = useMemo(() => conversations.reduce((n, c) => n + (c.unreadCount || 0), 0), [conversations]);

  useEffect(() => {
    document.title = totalUnread ? `(${totalUnread}) ChatX` : 'ChatX';
  }, [totalUnread]);

  return (
    <ChatContext.Provider
      value={{ conversations, loading, error, reload: load, typing, activeId, setActiveId, otherParticipant, markRead, openChatWith, upsertConversation, totalUnread }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export const useChat = () => useContext(ChatContext);
