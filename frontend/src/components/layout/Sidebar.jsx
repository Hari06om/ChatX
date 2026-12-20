import { useMemo, useState } from 'react';
import { Search, X, MessageSquarePlus, RefreshCw, Users, UsersRound } from 'lucide-react';
import { useChannels, channelInfo } from '../../context/ChannelsContext';
import { useAuth } from '../../context/AuthContext';
import useUserSearch from '../../hooks/useUserSearch';
import ChannelItem from '../chat/ChannelItem';
import UserListItem from '../chat/UserListItem';
import NewGroupModal from '../chat/NewGroupModal';
import EmptyState from '../common/EmptyState';
import Logo from '../common/Logo';
import Avatar from '../common/Avatar';

function SkeletonRows() {
  return Array.from({ length: 6 }).map((_, i) => (
    <div key={i} className="flex items-center gap-3 px-3 py-2.5">
      <div className="skeleton size-12 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2"><div className="skeleton h-3.5 w-1/2" /><div className="skeleton h-3 w-3/4" /></div>
    </div>
  ));
}

const SectionLabel = ({ children }) => <p className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wide uppercase opacity-50">{children}</p>;

export default function Sidebar({ className = '' }) {
  const { user } = useAuth();
  const { channels, loading, loadingMore, hasMore, error, reload, loadMore, openDirect, version } = useChannels();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('chats'); // chats | people
  const [groupOpen, setGroupOpen] = useState(false);
  const q = query.trim().toLowerCase();
  const searching = q.length > 0;
  const peopleVisible = searching || mode === 'people' || (!loading && channels.length === 0);
  const people = useUserSearch(query, peopleVisible);

  const filtered = useMemo(() => {
    if (!q) return channels;
    return channels.filter((c) => {
      const info = channelInfo(c, user._id);
      return info.name?.toLowerCase().includes(q) || info.others.some((u) => u.name?.toLowerCase().includes(q));
    });
  }, [channels, q, user._id, version]); // eslint-disable-line react-hooks/exhaustive-deps

  const startChat = (u) => {
    setQuery('');
    setMode('chats');
    openDirect(u._id);
  };

  const onScroll = (e) => {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight > 80) return;
    if (peopleVisible && mode === 'people') people.loadMore();
    else if (!searching) loadMore();
  };

  const peopleList = (
    <>
      {people.users.map((u) => <UserListItem key={u._id} user={u} onClick={startChat} />)}
      {people.loading && <div className="flex justify-center p-3"><span className="loading loading-spinner loading-sm" /></div>}
    </>
  );

  return (
    <aside className={`w-full min-h-0 flex-1 flex-col md:flex-none border-base-300 md:w-80 md:border-r lg:w-96 ${className}`}>
      <header className="flex items-center justify-between px-4 pt-4 pb-3">
        <div className="md:hidden"><Logo /></div>
        <h1 className="hidden text-xl font-bold md:block">Chats</h1>
        <div className="flex items-center gap-1">
          <button className="btn btn-ghost btn-sm btn-circle" onClick={() => setGroupOpen(true)} aria-label="New group" title="New group">
            <UsersRound className="size-5" />
          </button>
          <button className={`btn btn-ghost btn-sm btn-circle ${mode === 'people' ? 'btn-active' : ''}`} onClick={() => setMode((m) => (m === 'people' ? 'chats' : 'people'))} aria-label="New chat" title="New chat">
            <MessageSquarePlus className="size-5" />
          </button>
          <div className="md:hidden"><Avatar user={user} size="xs" /></div>
        </div>
      </header>

      <div className="px-4 pb-2">
        <label className="input input-sm flex h-10 w-full items-center gap-2 border-0 bg-base-200">
          <Search className="size-4 opacity-50" />
          <input type="text" className="grow" placeholder="Search people or chats" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
          {query && <button onClick={() => setQuery('')} aria-label="Clear search"><X className="size-4 opacity-60" /></button>}
        </label>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3" onScroll={onScroll}>
        {mode === 'people' && !searching ? (
          <>
            <SectionLabel>Start a new chat</SectionLabel>
            {peopleList}
            {!people.loading && !people.users.length && <EmptyState icon={Users} title="No one here yet" message="Invite a friend to register on ChatX." />}
          </>
        ) : loading && !searching ? (
          <SkeletonRows />
        ) : error && !searching ? (
          <EmptyState icon={RefreshCw} title="Couldn't load chats" message={error} action={<button className="btn btn-primary btn-sm" onClick={reload}>Retry</button>} />
        ) : searching ? (
          <>
            {filtered.length > 0 && <SectionLabel>Chats</SectionLabel>}
            {filtered.map((c) => <ChannelItem key={c.cid} channel={c} meId={user._id} version={version} />)}
            {people.users.length > 0 && <SectionLabel>People</SectionLabel>}
            {peopleList}
            {!people.loading && !filtered.length && !people.users.length && <EmptyState icon={Search} title="No results" message={`Nothing matches “${query}”.`} />}
          </>
        ) : channels.length ? (
          <>
            {channels.map((c) => <ChannelItem key={c.cid} channel={c} meId={user._id} version={version} />)}
            {loadingMore && <div className="flex justify-center p-3"><span className="loading loading-spinner loading-sm" /></div>}
            {hasMore && !loadingMore && <button className="btn btn-ghost btn-sm w-full" onClick={loadMore}>Load more chats</button>}
          </>
        ) : (
          <>
            <EmptyState icon={MessageSquarePlus} title="No conversations yet" message="Pick someone below to say hello, or create a group." className="pb-2" />
            {peopleList}
          </>
        )}
      </div>
      {groupOpen && <NewGroupModal onClose={() => setGroupOpen(false)} />}
    </aside>
  );
}
