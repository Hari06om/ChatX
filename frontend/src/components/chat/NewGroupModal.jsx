import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Users } from 'lucide-react';
import UserPicker from './UserPicker';
import { conversationApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function NewGroupModal({ onClose }) {
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);
  const [name, setName] = useState('');
  const [members, setMembers] = useState([]);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!image) return setPreview(null);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const toggle = (u) => setMembers((m) => (m.some((x) => x._id === u._id) ? m.filter((x) => x._id !== u._id) : [...m, u]));

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Give your group a name');
    if (members.length < 2) return toast.error('Pick at least 2 people');
    const fd = new FormData();
    fd.append('name', name.trim());
    fd.append('memberIds', JSON.stringify(members.map((m) => m._id)));
    if (image) fd.append('image', image);
    setSaving(true);
    try {
      const { channel } = await conversationApi.createGroup(fd);
      toast.success(`Group “${name.trim()}” created`);
      onClose();
      navigate(`/chat/${channel.id}`);
    } catch (err) {
      toast.error(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal modal-open modal-bottom sm:modal-middle" role="dialog" aria-modal="true" aria-label="New group">
      <form onSubmit={submit} className="modal-box flex max-h-[90dvh] flex-col gap-4 animate-pop">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><Users className="size-5 text-primary" /> New group</h3>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => fileRef.current?.click()} className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-base-200" aria-label="Group picture">
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <Camera className="size-5 opacity-50" />}
          </button>
          <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f && f.size <= 5 * 1024 * 1024) setImage(f); else if (f) toast.error('Image must be 5 MB or smaller'); }} />
          <input className="input w-full" placeholder="Group name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoFocus required />
        </div>
        <UserPicker selected={members} onToggle={toggle} />
        <div className="modal-action mt-0">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving || members.length < 2 || !name.trim()}>
            {saving && <span className="loading loading-spinner loading-sm" />} Create group{members.length ? ` (${members.length + 1})` : ''}
          </button>
        </div>
      </form>
      <div className="modal-backdrop bg-black/40" onClick={onClose} />
    </div>
  );
}
