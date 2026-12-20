import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, UserPlus, UserMinus, LogOut, Pencil, Camera, Crown } from 'lucide-react';
import Avatar from '../common/Avatar';
import UserPicker from './UserPicker';
import { conversationApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatLastSeen } from '../../utils/format';

/** Contact info for direct chats; member management for groups. */
export default function InfoPanel({ channel, info, meId, onClose }) {
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState([]);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(info.name);
  const [busy, setBusy] = useState(false);
  const { adminId } = info;

  const run = async (fn, success) => {
    setBusy(true);
    try {
      await fn();
      if (success) toast.success(success);
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const rename = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('name', name.trim());
    if (await run(() => conversationApi.updateGroup(channel.id, fd), 'Group renamed')) setEditing(false);
  };
  const changeImage = (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    run(() => conversationApi.updateGroup(channel.id, fd), 'Group picture updated');
  };
  const addMembers = async () => {
    if (await run(() => conversationApi.addMembers(channel.id, picked.map((u) => u._id)), `Added ${picked.length} member(s)`)) {
      setAdding(false);
      setPicked([]);
    }
  };
  const remove = async (u) => {
    if (await confirm({ title: `Remove ${u.name}?`, message: 'They will no longer see new messages in this group.', confirmText: 'Remove', danger: true }))
      run(() => conversationApi.removeMember(channel.id, u.id), `${u.name} removed`);
  };
  const leave = async () => {
    if (!(await confirm({ title: `Leave “${info.name}”?`, message: 'You will stop receiving messages from this group.', confirmText: 'Leave group', danger: true }))) return;
    if (await run(() => conversationApi.leave(channel.id), 'You left the group')) navigate('/');
  };

  return (
    <aside className="absolute inset-0 z-30 flex flex-col bg-base-100 animate-fade-in lg:static lg:w-80 lg:border-l lg:border-base-300">
      <div className="flex items-center justify-between border-b border-base-300 p-3">
        <p className="font-semibold">{info.isGroup ? 'Group info' : 'Contact info'}</p>
        <button className="btn btn-ghost btn-sm btn-circle" onClick={onClose} aria-label="Close"><X className="size-4" /></button>
      </div>
      <div className="scroll-thin flex-1 overflow-y-auto">
        <div className="flex flex-col items-center gap-2 p-6 text-center">
          <div className="relative">
            <Avatar user={{ name: info.name, image: info.image }} size="xl" online={info.isGroup ? undefined : info.online} />
            {info.isGroup && info.isAdmin && (
              <>
                <button className="btn btn-primary btn-circle btn-sm absolute right-0 bottom-0" onClick={() => fileRef.current?.click()} aria-label="Change group picture"><Camera className="size-4" /></button>
                <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => changeImage(e.target.files?.[0])} />
              </>
            )}
          </div>
          {editing ? (
            <form onSubmit={rename} className="mt-2 flex w-full gap-2">
              <input className="input input-sm flex-1" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoFocus />
              <button className="btn btn-primary btn-sm" disabled={busy || !name.trim()}>Save</button>
            </form>
          ) : (
            <h3 className="mt-2 flex items-center gap-2 text-xl font-bold">
              {info.name}
              {info.isGroup && info.isAdmin && <button className="btn btn-ghost btn-xs btn-circle" onClick={() => setEditing(true)} aria-label="Rename group"><Pencil className="size-3.5" /></button>}
            </h3>
          )}
          {info.isGroup ? (
            <p className="text-sm opacity-60">Group · {info.members.length} members</p>
          ) : (
            <>
              <p className="text-sm">{info.online ? <span className="text-success">online</span> : formatLastSeen(info.peer?.last_active)}</p>
              {(info.peer?.custom?.bio || info.peer?.bio) && <p className="mt-3 rounded-box bg-base-200 p-3 text-sm">{info.peer.custom?.bio || info.peer.bio}</p>}
            </>
          )}
        </div>

        {info.isGroup && (
          <div className="px-3 pb-4">
            <div className="flex items-center justify-between px-2 pb-1">
              <p className="text-xs font-semibold tracking-wide uppercase opacity-50">Members</p>
              {info.isAdmin && !adding && <button className="btn btn-ghost btn-xs" onClick={() => setAdding(true)}><UserPlus className="size-3.5" /> Add</button>}
            </div>
            {adding && (
              <div className="mb-3 rounded-box bg-base-200 p-3">
                <UserPicker selected={picked} onToggle={(u) => setPicked((p) => (p.some((x) => x._id === u._id) ? p.filter((x) => x._id !== u._id) : [...p, u]))} excludeIds={info.members.map((m) => m.user_id)} />
                <div className="mt-2 flex justify-end gap-2">
                  <button className="btn btn-ghost btn-sm" onClick={() => { setAdding(false); setPicked([]); }}>Cancel</button>
                  <button className="btn btn-primary btn-sm" disabled={!picked.length || busy} onClick={addMembers}>Add {picked.length || ''}</button>
                </div>
              </div>
            )}
            {info.members.map((m) => (
              <div key={m.user_id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-base-content/5">
                <Avatar user={m.user} size="sm" online={Boolean(m.user?.online)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.user?.name}{m.user_id === meId && ' (you)'}</p>
                  <p className="text-xs opacity-60">{m.user?.online ? 'online' : formatLastSeen(m.user?.last_active)}</p>
                </div>
                {m.user_id === adminId && <span className="badge badge-sm badge-soft badge-primary gap-1"><Crown className="size-3" /> Admin</span>}
                {info.isAdmin && m.user_id !== meId && (
                  <button className="btn btn-ghost btn-xs btn-circle text-error" disabled={busy} onClick={() => remove(m.user)} aria-label={`Remove ${m.user?.name}`}><UserMinus className="size-4" /></button>
                )}
              </div>
            ))}
            <button className="btn btn-error btn-outline btn-sm mt-4 w-full" onClick={leave} disabled={busy}><LogOut className="size-4" /> Leave group</button>
          </div>
        )}
      </div>
    </aside>
  );
}
