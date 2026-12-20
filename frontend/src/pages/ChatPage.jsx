import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MessageSquareDashed, ShieldAlert, X } from 'lucide-react';
import { conversationApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { useSocket } from '../context/SocketContext';
import useMessages from '../hooks/useMessages';
import ChatHeader from '../components/chat/ChatHeader';
import MessageList from '../components/chat/MessageList';
import MessageInput from '../components/chat/MessageInput';
import EmptyState from '../components/common/EmptyState';
import Avatar from '../components/common/Avatar';
import { formatLastSeen } from '../utils/format';

function ProfilePanel({ peer, onClose }) {
  const { isOnline, lastSeen } = useSocket();
  return (
    <aside className="absolute inset-0 z-30 flex flex-col bg-base-100 animate-fade-in lg:static lg:w-80 lg:border-l lg:border-base-300">
      <div className="flex items-center justify-between border-b border-base-300 p-3">
        <p className="font-semibold">Contact info</p>
        <button className="btn btn-ghost btn-sm btn-circle" onClick={onClose} aria-label="Close"><X className="size-4" /></button>
      </div>
      <div className="flex flex-col items-center gap-2 p-6 text-center">
        <Avatar user={peer} size="xl" online={isOnline(peer._id)} />
        <h3 className="mt-2 text-xl font-bold">{peer.name}</h3>
        <p className="text-sm opacity-60">{peer.email}</p>
        <p className="text-sm">{isOnline(peer._id) ? <span className="text-success">online</span> : formatLastSeen(lastSeen[peer._id] || peer.lastSeen)}</p>
        {peer.bio && <p className="mt-4 rounded-box bg-base-200 p-3 text-sm">{peer.bio}</p>}
      </div>
    </aside>
  );
}

export default function ChatPage() {
  const { conversationId } = useParams();
  const { user } = useAuth();
  const { conversations, otherParticipant, typing, setActiveId, markRead } = useChat();
  const [fetched, setFetched] = useState(null);
  const [showInfo, setShowInfo] = useState(false);
  const fromList = conversations.find((c) => c._id === conversationId);
  const conversation = fromList || (fetched?._id === conversationId ? fetched : null);
  const { messages, loading, loadingMore, hasMore, error, loadMore, sendText, sendFile, retry, discard } = useMessages(conversationId);
  const peer = otherParticipant(conversation);

  useEffect(() => {
    if (!fromList) conversationApi.get(conversationId).then((d) => setFetched(d.conversation)).catch(() => {});
  }, [conversationId, fromList]);

  useEffect(() => {
    setActiveId(conversationId);
    setShowInfo(false);
    return () => setActiveId(null);
  }, [conversationId, setActiveId]);

  // mark incoming messages read while this chat is open and visible
  const unreadIncoming = messages.filter((m) => m.sender?._id !== user._id && !m.isRead && !m.pending).length;
  const unreadCount = fromList?.unreadCount || 0;
  useEffect(() => {
    if (!unreadIncoming && !unreadCount) return;
    const run = () => !document.hidden && markRead(conversationId);
    run();
    document.addEventListener('visibilitychange', run);
    return () => document.removeEventListener('visibilitychange', run);
  }, [conversationId, unreadIncoming, unreadCount, markRead]);

  if (error) {
    const forbidden = error.status === 403 || error.status === 404;
    return (
      <EmptyState
        className="flex-1"
        icon={forbidden ? ShieldAlert : MessageSquareDashed}
        title={forbidden ? 'Conversation unavailable' : 'Could not load messages'}
        message={forbidden ? 'This conversation does not exist or you do not have access to it.' : error.message}
        action={<Link to="/" className="btn btn-primary btn-sm">Back to chats</Link>}
      />
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        {peer ? <ChatHeader peer={peer} isTyping={typing[conversationId]} onShowInfo={() => setShowInfo((s) => !s)} /> : (
          <div className="flex h-[61px] items-center gap-3 border-b border-base-300 px-4"><div className="skeleton size-10 rounded-full" /><div className="skeleton h-4 w-32" /></div>
        )}
        {loading ? (
          <div className="chat-wallpaper flex flex-1 items-center justify-center"><span className="loading loading-spinner loading-lg text-primary" /></div>
        ) : messages.length === 0 ? (
          <div className="chat-wallpaper flex flex-1">
            <EmptyState className="m-auto" icon={MessageSquareDashed} title="No messages yet" message={peer ? `Say hi to ${peer.name.split(' ')[0]} 👋` : ''} />
          </div>
        ) : (
          <MessageList
            messages={messages}
            userId={user._id}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onLoadMore={loadMore}
            isTyping={typing[conversationId]}
            onRetry={retry}
            onDiscard={discard}
          />
        )}
        <MessageInput conversationId={conversationId} onSendText={sendText} onSendFile={sendFile} />
      </div>
      {showInfo && peer && <ProfilePanel peer={peer} onClose={() => setShowInfo(false)} />}
    </div>
  );
}
