import { Link } from 'react-router-dom';
import { ArrowLeft, Phone, Video, Info } from 'lucide-react';
import Avatar from '../common/Avatar';
import { useCall } from '../../context/CallContext';
import { formatLastSeen } from '../../utils/format';

export default function ChatHeader({ channel, info, typingNames, onShowInfo }) {
  const { startCall, inCall, unavailable } = useCall();
  const subtitle = typingNames.length
    ? info.isGroup ? `${typingNames.join(', ')} ${typingNames.length > 1 ? 'are' : 'is'} typing…` : 'typing…'
    : info.isGroup
      ? `${info.members.length} members · ${info.onlineCount} online`
      : info.online ? 'online' : formatLastSeen(info.peer?.last_active);
  const highlight = typingNames.length || (!info.isGroup && info.online);

  const call = (callType) =>
    startCall({ members: info.others, callType, channelCid: channel.cid, isGroup: info.isGroup, title: info.name });

  return (
    <header className="flex items-center gap-2 border-b border-base-300 bg-base-100 px-2 py-2 sm:px-4">
      <Link to="/" className="btn btn-ghost btn-sm btn-circle md:hidden" aria-label="Back to chats"><ArrowLeft className="size-5" /></Link>
      <button onClick={onShowInfo} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left hover:bg-base-content/5">
        <Avatar user={{ name: info.name, image: info.image }} online={info.isGroup ? undefined : info.online} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-semibold leading-tight">{info.name}</p>
          <p className={`truncate text-xs ${highlight ? 'text-primary' : 'opacity-60'}`}>{subtitle}</p>
        </div>
      </button>
      <div className="flex items-center gap-1">
        <button className="btn btn-ghost btn-circle" disabled={inCall || unavailable || !info.others.length} onClick={() => call('audio')} aria-label="Audio call" title={info.isGroup ? 'Group audio call' : 'Audio call'}>
          <Phone className="size-5" />
        </button>
        <button className="btn btn-ghost btn-circle" disabled={inCall || unavailable || !info.others.length} onClick={() => call('video')} aria-label="Video call" title={info.isGroup ? 'Group video call' : 'Video call'}>
          <Video className="size-5" />
        </button>
        <button className="btn btn-ghost btn-circle hidden sm:inline-flex" onClick={onShowInfo} aria-label="Conversation info" title="Info"><Info className="size-5" /></button>
      </div>
    </header>
  );
}
