import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, Mail, UserRound } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import PasswordInput from '../components/common/PasswordInput';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  useEffect(() => {
    if (!picture) return setPreview(null);
    const url = URL.createObjectURL(picture);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);

  const onPick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) return setError('Profile picture must be an image');
    if (f.size > 5 * 1024 * 1024) return setError('Profile picture must be 5 MB or smaller');
    setError('');
    setPicture(f);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Name must be at least 2 characters');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('email', form.email.trim());
    fd.append('password', form.password);
    if (picture) fd.append('profilePicture', picture);
    setSubmitting(true);
    try {
      await register(fd);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Join ChatX in less than a minute">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="alert alert-error alert-soft text-sm">
            {error}
            {/already registered/i.test(error) && <Link to="/login" className="link font-medium">Sign in instead</Link>}
          </div>
        )}
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => fileRef.current?.click()} className="group relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-base-200 ring-2 ring-base-300" aria-label="Choose profile picture">
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <UserRound className="size-8 opacity-40" />}
            <span className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition group-hover:opacity-100"><Camera className="size-5 text-white" /></span>
          </button>
          <div className="text-sm">
            <p className="font-medium">Profile picture</p>
            <p className="opacity-60">Optional · JPG, PNG, GIF or WebP, up to 5 MB</p>
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden onChange={onPick} />
        </div>
        <label className="input input-bordered flex w-full items-center gap-2">
          <UserRound className="size-4 opacity-50" />
          <input name="name" className="grow" placeholder="Full name" value={form.name} onChange={onChange} autoComplete="name" required minLength={2} maxLength={50} />
        </label>
        <label className="input input-bordered flex w-full items-center gap-2">
          <Mail className="size-4 opacity-50" />
          <input type="email" name="email" className="grow" placeholder="Email address" value={form.email} onChange={onChange} autoComplete="email" required />
        </label>
        <PasswordInput value={form.password} onChange={onChange} autoComplete="new-password" placeholder="Password (min. 6 characters)" />
        <PasswordInput name="confirm" value={form.confirm} onChange={onChange} autoComplete="new-password" placeholder="Confirm password" />
        <button className="btn btn-primary w-full" disabled={submitting}>
          {submitting && <span className="loading loading-spinner loading-sm" />} Create account
        </button>
      </form>
      <p className="mt-6 text-center text-sm opacity-70">
        Already have an account? <Link to="/login" className="link link-primary font-medium">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
