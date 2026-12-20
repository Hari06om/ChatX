import { useEffect, useRef, useState } from 'react';
import { Camera, Trash2, Mail, CalendarDays } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import Avatar from '../components/common/Avatar';
import PageHeader from '../components/layout/PageHeader';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: user.name, bio: user.bio || '' });
  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!picture) return setPreview(null);
    const url = URL.createObjectURL(picture);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);

  const dirty = form.name !== user.name || form.bio !== (user.bio || '') || picture;

  const save = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return toast.error('Name must be at least 2 characters');
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('bio', form.bio.trim());
    if (picture) fd.append('profilePicture', picture);
    setSaving(true);
    try {
      await updateProfile(fd);
      setPicture(null);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const removePicture = async () => {
    if (!(await confirm({ title: 'Remove profile picture?', confirmText: 'Remove', danger: true }))) return;
    const fd = new FormData();
    fd.append('removePicture', 'true');
    try {
      await updateProfile(fd);
      toast.success('Profile picture removed');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onPick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast.error('Please choose an image');
    if (f.size > 5 * 1024 * 1024) return toast.error('Image must be 5 MB or smaller');
    setPicture(f);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title="Profile" subtitle="How others see you on ChatX" />
      <div className="scroll-thin flex-1 overflow-y-auto">
        <form onSubmit={save} className="mx-auto max-w-xl space-y-6 p-4 sm:p-8 animate-fade-in">
          <div className="flex flex-col items-center gap-4 rounded-box bg-base-200 p-6 sm:flex-row">
            <div className="relative">
              {preview ? <img src={preview} alt="" className="size-28 rounded-full object-cover" /> : <Avatar user={user} size="xl" />}
              <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-primary btn-circle btn-sm absolute right-0 bottom-0" aria-label="Change profile picture">
                <Camera className="size-4" />
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden onChange={onPick} />
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-xl font-bold">{user.name}</h2>
              <p className="flex items-center justify-center gap-1.5 text-sm opacity-60 sm:justify-start"><Mail className="size-3.5" /> {user.email}</p>
              <p className="flex items-center justify-center gap-1.5 text-sm opacity-60 sm:justify-start"><CalendarDays className="size-3.5" /> Joined {new Date(user.createdAt).toLocaleDateString([], { month: 'long', year: 'numeric' })}</p>
              {user.profilePicture && !picture && (
                <button type="button" onClick={removePicture} className="btn btn-ghost btn-xs mt-2 text-error"><Trash2 className="size-3" /> Remove picture</button>
              )}
            </div>
          </div>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Display name</legend>
            <input className="input w-full" value={form.name} maxLength={50} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">About</legend>
            <textarea className="textarea h-24 w-full" value={form.bio} maxLength={160} placeholder="Hey there! I'm using ChatX." onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            <p className="label justify-end">{form.bio.length}/160</p>
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Email</legend>
            <input className="input w-full" value={user.email} disabled />
          </fieldset>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" disabled={!dirty || saving} onClick={() => { setForm({ name: user.name, bio: user.bio || '' }); setPicture(null); }}>Reset</button>
            <button className="btn btn-primary" disabled={!dirty || saving}>{saving && <span className="loading loading-spinner loading-sm" />} Save changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}
