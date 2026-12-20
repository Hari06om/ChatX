import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { conversationApi } from '../services/api';
import { useStream } from './StreamContext';
import { useSettings } from './SettingsContext';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';
import { messagePreview, toDate } from '../utils/format';
import { playMessageSound } from '../utils/sound';

const ChannelsContext = createContext(null);
const PAGE = 20;
const REFRESH_EVENTS = [
  'message.new', 'message.updated', 'message.deleted', 'message.read', 'notification.mark_read',
  'typing.start', 'typing.stop', 'user.presence.changed', 'user.updated',
  'channel.updated', 'channel.truncated', 'member.added', 'member.removed', 'member.updated',
];
const RELOAD_EVENTS = ['notification.message_new', 'notification.added_to_channel', 'notification.removed_from_channel', 'channel.deleted', 'channel.hidden', 'channel.visible'];

/** Custom channel fields (name, image, isGroup, adminId) live under data.custom in stream-chat v10. */
export const channelField = (channel, key) => channel?.data?.custom?.[key] ?? channel?.data?.[key];
export const latestMessage = (channel) => channel?.messagePaginator?.latestMessage || null;
export const lastActivity = (channel) =>
  toDate(latestMessage(channel)?.created_at || channel?.data?.last_message_at || channel?.data?.created_at) || new Date(0);

/** Helpers shared by the list, header and call UI. */
export function channelInfo(channel, meId) {
  if (!channel) return {};
  const members = Object.values(channel.state.members || {});
  const isGroup = Boolean(channelField(channel, 'isGroup'));
  const others = members.filter((m) => m.user_id !== meId).map((m) => m.user).filter(Boolean);
  const peer = isGroup ? null : others[0];
  return {
    isGroup,
    peer,
    others,
    members,
    name: isGroup ? channelField(channel, 'name') || others.map((u) => u.name).join(', ') : peer?.name || 'Unknown user',
    image: isGroup ? channelField(channel, 'image') : peer?.image,
    online: isGroup ? others.some((u) => u.online) : Boolean(peer?.online),
    onlineCount: others.filter((u) => u.online).length + 1,
    adminId: channelField(channel, 'adminId') || channel.data?.created_by?.id,
    isAdmin: (channelField(channel, 'adminId') || channel.data?.created_by?.id) === meId,
  };
}

export function ChannelsProvider({ children }) {
  const { chatClient: client } = useStream();
  const meId = useAuth().user?._id;
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0); // bumps on any live change so previews re-render
  const [activeCid, setActiveCid] = useState(null);
  const activeRef = useRef(null);
  activeRef.current = activeCid;
  const countRef = useRef(PAGE);

  const query = useCallback(
    async (offset, limit) =>
      client.queryChannelsAndHydrate({
        filter_conditions: { type: 'messaging', members: { $in: [meId] } },
        sort: [{ field: 'last_message_at', direction: -1 }, { field: 'created_at', direction: -1 }],
        limit,
        offset,
        watch: true,
        state: true,
        presence: true,
      }),
    [client, meId]
  );

  const load = useCallback(async () => {
    if (!client) return;
    setError(null);
    try {
      const limit = Math.max(countRef.current, PAGE);
      const list = await query(0, limit);
      setChannels(list);
      setHasMore(list.length === limit);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [client, query]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await query(channels.length, PAGE);
      setChannels((list) => [...list, ...next.filter((c) => !list.some((x) => x.cid === c.cid))]);
      setHasMore(next.length === PAGE);
      countRef.current = channels.length + next.length;
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoadingMore(false);
    }
  }, [channels.length, hasMore, loadingMore, query, toast]);

  // live updates
  useEffect(() => {
    if (!client) return;
    const bump = () => setVersion((v) => v + 1);
    const resort = () => setChannels((list) => [...list].sort((a, b) => lastActivity(b) - lastActivity(a)));
    const onEvent = (e) => {
      if (RELOAD_EVENTS.includes(e.type)) load();
      if (e.type === 'message.new') resort();
      if (e.type === 'message.new' && e.user?.id !== meId && e.cid !== activeRef.current) notify(e);
      if (e.type === 'notification.message_new') notify(e);
      bump();
    };
    const subs = [...REFRESH_EVENTS, ...RELOAD_EVENTS].map((t) => client.on(t, onEvent));
    const conn = client.on('connection.recovered', load);
    return () => {
      subs.forEach((s) => s.unsubscribe());
      conn.unsubscribe();
    };
  }, [client, load]); // eslint-disable-line react-hooks/exhaustive-deps

  const notify = useCallback(
    (e) => {
      const msg = e.message;
      if (!msg || msg.user?.id === meId || msg.parent_id) return;
      const channel = e.channel_id && client.activeChannels[e.cid];
      const title = channelField(channel, 'isGroup') ? `${msg.user?.name} · ${channelField(channel, 'name')}` : msg.user?.name || 'New message';
      const body = settings.showPreviews ? messagePreview(msg) : 'New message';
      if (settings.sound) playMessageSound();
      if (document.hidden && settings.desktopNotifications && 'Notification' in window && Notification.permission === 'granted') {
        const n = new Notification(title, { body, icon: msg.user?.image || '/favicon.svg', tag: e.cid });
        n.onclick = () => { window.focus(); navigate(`/chat/${e.channel_id}`); n.close(); };
      } else if (!document.hidden) {
        toast.info(body, { title, onClick: () => navigate(`/chat/${e.channel_id}`) });
      }
    },
    [client, meId, settings, toast, navigate]
  );

  const openDirect = useCallback(
    async (userId) => {
      try {
        const { channel } = await conversationApi.direct(userId);
        navigate(`/chat/${channel.id}`);
      } catch (e) {
        toast.error(e.message);
      }
    },
    [navigate, toast]
  );

  const totalUnread = useMemo(
    () => channels.reduce((n, c) => n + (c.countUnread?.() || 0), 0),
    [channels, version] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    document.title = totalUnread ? `(${totalUnread}) ChatX` : 'ChatX';
  }, [totalUnread]);

  return (
    <ChannelsContext.Provider
      value={{ channels, loading, loadingMore, hasMore, error, version, reload: load, loadMore, activeCid, setActiveCid, openDirect, totalUnread }}
    >
      {children}
    </ChannelsContext.Provider>
  );
}

export const useChannels = () => useContext(ChannelsContext);
