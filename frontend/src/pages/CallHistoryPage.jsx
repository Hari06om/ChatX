import { useCallback, useEffect, useState } from 'react';
import { Phone, Video, PhoneIncoming, PhoneOutgoing, PhoneMissed, PhoneOff, RefreshCw } from 'lucide-react';
import { callApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { useSocketEvent } from '../context/SocketContext';
import Avatar from '../components/common/Avatar';
import EmptyState from '../components/common/EmptyState';
import PageHeader from '../components/layout/PageHeader';
import { formatDuration, formatTime } from '../utils/format';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'missed', label: 'Missed', params: { status: 'missed' } },
  { key: 'audio', label: 'Audio', params: { type: 'audio' } },
  { key: 'video', label: 'Video', params: { type: 'video' } },
];

const STATUS_BADGE = {
  completed: 'badge-success',
  missed: 'badge-error',
  rejected: 'badge-warning',
  failed: 'badge-ghost',
};

export default function CallHistoryPage() {
  const { user } = useAuth();
  const { startCall, call: activeCall } = useCall();
  const [filter, setFilter] = useState('all');
  const [calls, setCalls] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError(null);
    try {
      const d = await callApi.list({ page: p, limit: 30, ...FILTERS.find((f) => f.key === filter).params });
      setCalls((c) => (p === 1 ? d.calls : [...c, ...d.calls]));
      setPage(d.page);
      setPages(d.pages);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(1); }, [load]);

  // refresh when a call finishes
  const refresh = useCallback(() => setTimeout(() => load(1), 500), [load]);
  useSocketEvent('call:end', refresh);
  useSocketEvent('call:missed', refresh);
  useSocketEvent('call:reject', refresh);
  useEffect(() => { if (activeCall.status === 'ended') refresh(); }, [activeCall.status, refresh]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title="Call history" subtitle="Your recent audio and video calls" />
      <div className="flex gap-2 overflow-x-auto px-3 py-3 sm:px-6" role="tablist">
        {FILTERS.map((f) => (
          <button key={f.key} role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)} className={`btn btn-sm rounded-full ${filter === f.key ? 'btn-primary' : 'btn-ghost bg-base-200'}`}>{f.label}</button>
        ))}
      </div>
      <div className="scroll-thin flex-1 overflow-y-auto px-2 pb-4 sm:px-4">
        {error ? (
          <EmptyState icon={RefreshCw} title="Couldn't load calls" message={error} action={<button className="btn btn-primary btn-sm" onClick={() => load(1)}>Retry</button>} />
        ) : loading && !calls.length ? (
          <div className="flex justify-center p-10"><span className="loading loading-spinner loading-lg text-primary" /></div>
        ) : !calls.length ? (
          <EmptyState icon={Phone} title="No calls yet" message="Start an audio or video call from any chat." />
        ) : (
          <ul className="mx-auto max-w-3xl">
            {calls.map((c) => {
              const outgoing = c.caller?._id === user._id;
              const peer = outgoing ? c.receiver : c.caller;
              const missedForMe = !outgoing && c.status === 'missed';
              const DirIcon = c.status === 'missed' ? PhoneMissed : c.status === 'rejected' ? PhoneOff : outgoing ? PhoneOutgoing : PhoneIncoming;
              const TypeIcon = c.callType === 'video' ? Video : Phone;
              return (
                <li key={c._id} className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-base-content/5">
                  <Avatar user={peer} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${missedForMe ? 'text-error' : ''}`}>{peer?.name || 'Deleted user'}</p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm opacity-70">
                      <DirIcon className={`size-3.5 ${c.status === 'missed' ? 'text-error' : c.status === 'completed' ? 'text-success' : ''}`} />
                      <span>{outgoing ? 'Outgoing' : 'Incoming'}</span>
                      <span className={`badge badge-xs badge-soft ${STATUS_BADGE[c.status]}`}>{c.status}</span>
                      {c.status === 'completed' && <span>· {formatDuration(c.duration)}</span>}
                    </p>
                    <p className="text-xs opacity-50">{new Date(c.createdAt).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {formatTime(c.createdAt)}</p>
                  </div>
                  <button className="btn btn-ghost btn-circle" disabled={!peer || activeCall.status !== 'idle'} onClick={() => startCall(peer, c.callType)} aria-label={`Call ${peer?.name} back (${c.callType})`} title={`${c.callType} call`}>
                    <TypeIcon className="size-5 text-primary" />
                  </button>
                </li>
              );
            })}
            {page < pages && (
              <li className="flex justify-center p-3"><button className="btn btn-sm" disabled={loading} onClick={() => load(page + 1)}>{loading && <span className="loading loading-spinner loading-xs" />} Load more</button></li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
