import Avatar from '../common/Avatar';
import { useSocket } from '../../context/SocketContext';
import { formatLastSeen } from '../../utils/format';

export default function UserListItem({ user, onClick, right }) {
  const { isOnline, lastSeen } = useSocket();
  const online = isOnline(user._id);
  return (
    <button onClick={() => onClick(user)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-base-content/5">
      <Avatar user={user} online={online} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{user.name}</p>
        <p className="truncate text-sm opacity-60">{online ? <span className="text-success">online</span> : user.bio || formatLastSeen(lastSeen[user._id] || user.lastSeen)}</p>
      </div>
      {right}
    </button>
  );
}
