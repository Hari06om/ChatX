import { memo } from 'react';
import { NavLink } from 'react-router-dom';
import { Check, CheckCheck } from 'lucide-react';
import Avatar from '../common/Avatar';
import { channelInfo, latestMessage } from '../../context/ChannelsContext';
import { formatListTime, messagePreview, toDate } from '../../utils/format';

function ChannelItem({ channel, meId }) {
  const info = channelInfo(channel, meId);
  const last = latestMessage(channel);
  const unread = channel.countUnread();
  const typing = Object.values(channel.state.typing || {}).filter((t) => t.user?.id !== meId);
  const mine = last?.user?.id === meId;
  const readByOthers = mine && Object.values(channel.state.read || {}).some((r) => r.user?.id !== meId && toDate(r.last_read) >= toDate(last.created_at));

  return (
    <NavLink
      to={`/chat/${channel.id}`}
      className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${isActive ? 'bg-primary/10' : 'hover:bg-base-content/5'}`}
    >
      <Avatar user={{ name: info.name, image: info.image }} online={info.isGroup ? undefined : info.online} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate font-semibold">{info.name}</p>
          <span className={`shrink-0 text-xs ${unread ? 'font-semibold text-primary' : 'opacity-50'}`}>
            {formatListTime(last?.created_at || channel.data?.last_message_at || channel.data?.created_at)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          {typing.length ? (
            <p className="truncate text-sm font-medium text-primary">
              {info.isGroup ? `${typing[0].user?.name?.split(' ')[0]} is typing…` : 'typing…'}
            </p>
          ) : (
            <p className={`flex min-w-0 items-center gap-1 text-sm ${unread ? 'font-medium' : 'opacity-60'}`}>
              {mine && (readByOthers ? <CheckCheck className="size-3.5 shrink-0 text-info" /> : <Check className="size-3.5 shrink-0" />)}
              <span className="truncate">
                {info.isGroup && last && !mine && last.type !== 'system' ? `${last.user?.name?.split(' ')[0]}: ` : ''}
                {last ? messagePreview(last) : info.isGroup ? `${info.members.length} members` : 'Say hi 👋'}
              </span>
            </p>
          )}
          {unread > 0 && <span className="badge badge-primary badge-sm shrink-0 font-semibold">{unread > 99 ? '99+' : unread}</span>}
        </div>
      </div>
    </NavLink>
  );
}

// re-renders are driven by the `version` prop from ChannelsContext
export default memo(ChannelItem, (a, b) => a.channel === b.channel && a.version === b.version);
