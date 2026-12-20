import { Link } from 'react-router-dom';
import { ArrowLeft, Phone, Video } from 'lucide-react';
import Avatar from '../common/Avatar';
import { useSocket } from '../../context/SocketContext';
import { useCall } from '../../context/CallContext';
import { formatLastSeen } from '../../utils/format';

export default function ChatHeader({ peer, isTyping, onShowInfo }) {
  const { isOnline, lastSeen } = useSocket();
  const { startCall, call } = useCall();
  const online = isOnline(peer?._id);
  const busy = call.status !== 'idle';

  return (
    <header className="flex items-center gap-2 border-b border-base-300 bg-base-100 px-2 py-2 sm:px-4">
      <Link to="/" className="btn btn-ghost btn-sm btn-circle md:hidden" aria-label="Back to chats"><ArrowLeft className="size-5" /></Link>
      <button onClick={onShowInfo} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left hover:bg-base-content/5">
        <Avatar user={peer} online={online} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-semibold leading-tight">{peer?.name}</p>
          <p className={`truncate text-xs ${isTyping || online ? 'text-primary' : 'opacity-60'}`}>
            {isTyping ? 'typing…' : online ? 'online' : formatLastSeen(lastSeen[peer?._id] || peer?.lastSeen)}
          </p>
        </div>
      </button>
      <div className="flex items-center gap-1">
        <button className="btn btn-ghost btn-circle" disabled={busy} onClick={() => startCall(peer, 'audio')} aria-label={`Audio call ${peer?.name}`} title="Audio call">
          <Phone className="size-5" />
        </button>
        <button className="btn btn-ghost btn-circle" disabled={busy} onClick={() => startCall(peer, 'video')} aria-label={`Video call ${peer?.name}`} title="Video call">
          <Video className="size-5" />
        </button>
      </div>
    </header>
  );
}
