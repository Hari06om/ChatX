import { memo } from 'react';
import Avatar from '../common/Avatar';

function UserListItem({ user, onClick, selected, right }) {
  return (
    <button
      type="button"
      onClick={() => onClick(user)}
      aria-pressed={selected}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${selected ? 'bg-primary/10' : 'hover:bg-base-content/5'}`}
    >
      <Avatar user={user} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{user.name}</p>
        <p className="truncate text-sm opacity-60">{user.bio || user.email}</p>
      </div>
      {right}
    </button>
  );
}

export default memo(UserListItem);
