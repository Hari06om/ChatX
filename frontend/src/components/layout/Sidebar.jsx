import { useMemo, useState } from 'react';
import { Search, X, MessageSquarePlus, RefreshCw, Users } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import useUserSearch from '../../hooks/useUserSearch';
import ConversationItem from '../chat/ConversationItem';
import UserListItem from '../chat/UserListItem';
import EmptyState from '../common/EmptyState';
import Logo from '../common/Logo';
import Avatar from '../common/Avatar';
import { messagePreview } from '../../utils/format';

function SkeletonRows() {
  return Array.from({ length: 6 }).map((_, i) => (
    <div key={i} className="flex items-center gap-3 px-3 py-2.5">
      <div className="skeleton size-12 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2"><div className="skeleton h-3.5 w-1/2" /><div className="skeleton h-3 w-3/4" /></div>
    </div>
  ));
}

export default function Sidebar({ className = '' }) {
  const { user } = useAuth();
  const { conversations, loading, error, reload, otherParticipant, openChatWith } = useChat();
  const [query, setQuery] = useState('');
  const [showPeople, setShowPeople] = useState(false);
  const q = query.trim().toLowerCase();
  const searching = q.length > 0;
  const { users, loading: usersLoading } = useUserSearch(query, searching || showPeople || (!loading && conversations.length === 0));

  const filtered = useMemo(() => {
    if (!q) return conversations;
    return conversations.filter((c) => {
      const o = otherParticipant(c);
      return o?.name?.toLowerCase().includes(q) || o?.email?.toLowerCase().includes(q) || messagePreview(c.lastMessage)?.toLowerCase().includes(q);
    });
  }, [conversations, q, otherParticipant]);

  // people already listed under matching chats are not repeated
  const people = searching ? users.filter((u) => !filtered.some((c) => otherParticipant(c)?._id === u._id)) : users;

  const startChat = (u) => {
    setQuery('');
    setShowPeople(false);
    openChatWith(u._id);
  };

  return (
    <aside className={`w-full min-h-0 flex-col border-base-300 md:w-80 md:border-r lg:w-96 ${className}`}>
      <header className="flex items-center justify-between px-4 pt-4 pb-3">
        <div className="md:hidden"><Logo /></div>
        <h1 className="hidden text-xl font-bold md:block">Chats</h1>
        <div className="flex items-center gap-1">
          <button className={`btn btn-ghost btn-sm btn-circle ${showPeople ? 'btn-active' : ''}`} onClick={() => setShowPeople((s) => !s)} aria-label="New chat" title="New chat">
            <MessageSquarePlus className="size-5" />
          </button>
          <div className="md:hidden"><Avatar user={user} size="xs" /></div>
        </div>
      </header>

      <div className="px-4 pb-2">
        <label className="input input-sm flex h-10 w-full items-center gap-2 border-0 bg-base-200">
          <Search className="size-4 opacity-50" />
          <input type="search" className="grow" placeholder="Search people or messages" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
          {query && <button onClick={() => setQuery('')} aria-label="Clear search"><X className="size-4 opacity-60" /></button>}
        </label>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {showPeople && !searching ? (
          <>
            <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide uppercase opacity-50">Start a new chat</p>
            {usersLoading ? <SkeletonRows /> : users.length ? users.map((u) => <UserListItem key={u._id} user={u} onClick={startChat} />) : (
              <EmptyState icon={Users} title="No one here yet" message="Invite a friend to register on ChatX." />
            )}
          </>
        ) : loading ? (
          <SkeletonRows />
        ) : error ? (
          <EmptyState icon={RefreshCw} title="Couldn't load chats" message={error} action={<button className="btn btn-primary btn-sm" onClick={reload}>Retry</button>} />
        ) : searching ? (
          <>
            {filtered.length > 0 && <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide uppercase opacity-50">Chats</p>}
            {filtered.map((c) => <ConversationItem key={c._id} conversation={c} />)}
            {people.length > 0 && <p className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wide uppercase opacity-50">People</p>}
            {people.map((u) => <UserListItem key={u._id} user={u} onClick={startChat} />)}
            {usersLoading && <div className="flex justify-center p-4"><span className="loading loading-spinner loading-sm" /></div>}
            {!usersLoading && !filtered.length && !people.length && <EmptyState icon={Search} title="No results" message={`Nothing matches “${query}”.`} />}
          </>
        ) : conversations.length ? (
          conversations.map((c) => <ConversationItem key={c._id} conversation={c} />)
        ) : (
          <>
            <EmptyState icon={MessageSquarePlus} title="No conversations yet" message="Pick someone below to say hello." className="pb-2" />
            {users.map((u) => <UserListItem key={u._id} user={u} onClick={startChat} />)}
          </>
        )}
      </div>
    </aside>
  );
}
