import { NavLink } from 'react-router-dom';
import Avatar from '../common/Avatar';
import ReadStatus from './ReadStatus';
import { formatListTime, messagePreview } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useChat } from '../../context/ChatContext';

export default function ConversationItem({ conversation }) {
  const { user } = useAuth();
  const { isOnline } = useSocket();
  const { otherParticipant, typing } = useChat();
  const other = otherParticipant(conversation);
  const last = conversation.lastMessage;
  const mine = last && (last.sender?._id || last.sender) === user._id;
  const unread = conversation.unreadCount || 0;

  return (
    <NavLink
      to={`/chat/${conversation._id}`}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${isActive ? 'bg-primary/10' : 'hover:bg-base-content/5'}`
      }
    >
      <Avatar user={other} online={isOnline(other?._id)} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate font-semibold">{other?.name}</p>
          <span className={`shrink-0 text-xs ${unread ? 'font-semibold text-primary' : 'opacity-50'}`}>{formatListTime(last?.createdAt || conversation.updatedAt)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          {typing[conversation._id] ? (
            <p className="truncate text-sm font-medium text-primary">typing…</p>
          ) : (
            <p className={`flex min-w-0 items-center gap-1 text-sm ${unread ? 'font-medium' : 'opacity-60'}`}>
              {mine && <ReadStatus message={last} className="size-3.5 shrink-0" />}
              <span className="truncate">{messagePreview(last)}</span>
            </p>
          )}
          {unread > 0 && <span className="badge badge-primary badge-sm shrink-0 font-semibold">{unread > 99 ? '99+' : unread}</span>}
        </div>
      </div>
    </NavLink>
  );
}
