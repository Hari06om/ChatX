import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Channel, MessageList, MessageComposer } from 'stream-chat-react';
import { ShieldAlert } from 'lucide-react';
import { useStream } from '../context/StreamContext';
import { useChannels, channelInfo } from '../context/ChannelsContext';
import { useAuth } from '../context/AuthContext';
import ChatHeader from '../components/chat/ChatHeader';
import InfoPanel from '../components/chat/InfoPanel';
import EmptyState from '../components/common/EmptyState';

export default function ChatPage() {
  const { channelId } = useParams();
  const { user } = useAuth();
  const { chatClient: client } = useStream();
  const { setActiveCid, version } = useChannels();
  const [channel, setChannel] = useState(null);
  const [error, setError] = useState(null);
  const [showInfo, setShowInfo] = useState(false);

  // load + watch the channel; Stream enforces that only members can read it
  useEffect(() => {
    if (!client) return;
    let cancelled = false;
    setChannel(null);
    setError(null);
    setShowInfo(false);
    const ch = client.channel('messaging', channelId);
    ch.watch({ presence: true })
      .then(() => {
        if (cancelled) return;
        if (!ch.state.members[user._id]) throw Object.assign(new Error('not a member'), { forbidden: true });
        setChannel(ch);
        setActiveCid(ch.cid);
      })
      .catch((e) => !cancelled && setError(e));
    return () => {
      cancelled = true;
      setActiveCid(null);
    };
  }, [client, channelId, user._id, setActiveCid]);

  // mark read when the tab regains focus
  useEffect(() => {
    if (!channel) return;
    const onVisible = () => !document.hidden && channel.countUnread() && channel.markRead().catch(() => {});
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [channel]);

  if (error) {
    return (
      <EmptyState
        className="flex-1"
        icon={ShieldAlert}
        title="Conversation unavailable"
        message="This conversation doesn't exist or you're not a member of it."
        action={<Link to="/" className="btn btn-primary btn-sm">Back to chats</Link>}
      />
    );
  }

  if (!channel) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="flex h-[61px] items-center gap-3 border-b border-base-300 px-4"><div className="skeleton size-10 rounded-full" /><div className="skeleton h-4 w-32" /></div>
        <div className="chat-wallpaper flex flex-1 items-center justify-center"><span className="loading loading-spinner loading-lg text-primary" /></div>
      </div>
    );
  }

  const info = channelInfo(channel, user._id);
  const typingNames = Object.values(channel.state.typing || {})
    .filter((t) => t.user?.id !== user._id && !t.parent_id)
    .map((t) => t.user?.name?.split(' ')[0]);

  return (
    <div className="relative flex min-h-0 flex-1" data-version={version}>
      <div className="flex min-w-0 flex-1 flex-col">
        <ChatHeader channel={channel} info={info} typingNames={typingNames} onShowInfo={() => setShowInfo((s) => !s)} />
        <div className="chatx-stream flex min-h-0 flex-1 flex-col">
          <Channel channel={channel}>
            <div className="flex h-full min-h-0 flex-col">
              <MessageList returnAllReadData />
              <MessageComposer focus />
            </div>
          </Channel>
        </div>
      </div>
      {showInfo && <InfoPanel channel={channel} info={info} meId={user._id} onClose={() => setShowInfo(false)} />}
    </div>
  );
}
