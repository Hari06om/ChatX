import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import PasswordInput from '../components/common/PasswordInput';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setSubmitting(true);
    try {
      const { user } = await authApi.resetPassword(token, form.password);
      setUser(user);
      toast.success('Password updated. You are signed in.');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  if (!/^[a-f0-9]{64}$/.test(token)) {
    return (
      <AuthLayout title="Invalid reset link" subtitle="This link is incomplete or has been mangled by your email app.">
        <Link to="/forgot-password" className="btn btn-primary w-full">Request a new link</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Your other sessions will be signed out">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="alert alert-error alert-soft text-sm">
            {error} {/expired|invalid/i.test(error) && <Link to="/forgot-password" className="link">Request a new link</Link>}
          </div>
        )}
        <PasswordInput name="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="New password" autoComplete="new-password" />
        <PasswordInput name="confirm" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} placeholder="Confirm new password" autoComplete="new-password" />
        <button className="btn btn-primary w-full" disabled={submitting}>{submitting && <span className="loading loading-spinner loading-sm" />} Update password</button>
      </form>
    </AuthLayout>
  );
}
