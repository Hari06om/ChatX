import { useState } from 'react';
import { Search, Check } from 'lucide-react';
import useUserSearch from '../../hooks/useUserSearch';
import UserListItem from './UserListItem';

/** Searchable, paginated multi-select of ChatX users. */
export default function UserPicker({ selected, onToggle, excludeIds = [] }) {
  const [query, setQuery] = useState('');
  const { users, loading, hasMore, loadMore, error } = useUserSearch(query);
  const list = users.filter((u) => !excludeIds.includes(u._id));
  const isSelected = (u) => selected.some((s) => s._id === u._id);

  return (
    <div className="flex min-h-0 flex-col gap-2">
      <label className="input input-sm flex h-10 w-full items-center gap-2 bg-base-200">
        <Search className="size-4 opacity-50" />
        <input type="text" className="grow" placeholder="Search people" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search people" />
      </label>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((u) => (
            <button type="button" key={u._id} className="badge badge-primary gap-1 py-3" onClick={() => onToggle(u)} aria-label={`Remove ${u.name}`}>{u.name} ✕</button>
          ))}
        </div>
      )}
      <div
        className="scroll-thin max-h-72 min-h-40 overflow-y-auto"
        onScroll={(e) => { const el = e.currentTarget; if (el.scrollHeight - el.scrollTop - el.clientHeight < 60) loadMore(); }}
      >
        {error && <p className="p-3 text-sm text-error">{error}</p>}
        {list.map((u) => (
          <UserListItem key={u._id} user={u} selected={isSelected(u)} onClick={onToggle}
            right={<span className={`grid size-5 place-items-center rounded-full border ${isSelected(u) ? 'border-primary bg-primary text-primary-content' : 'border-base-content/30'}`}>{isSelected(u) && <Check className="size-3" />}</span>} />
        ))}
        {loading && <div className="flex justify-center p-3"><span className="loading loading-spinner loading-sm" /></div>}
        {!loading && !list.length && <p className="p-4 text-center text-sm opacity-60">No people found</p>}
        {hasMore && !loading && <button type="button" className="btn btn-ghost btn-sm w-full" onClick={loadMore}>Load more</button>}
      </div>
    </div>
  );
}
