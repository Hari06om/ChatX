import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import PasswordInput from '../components/common/PasswordInput';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue to ChatX">
      <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
        {error && <div role="alert" className="alert alert-error alert-soft text-sm">{error}</div>}
        <label className="input input-bordered flex w-full items-center gap-2">
          <Mail className="size-4 opacity-50" />
          <input type="email" name="email" className="grow" placeholder="Email address" value={form.email} onChange={onChange} autoComplete="email" required autoFocus />
        </label>
        <PasswordInput value={form.password} onChange={onChange} />
        <div className="-mt-2 text-right"><Link to="/forgot-password" className="link link-hover text-sm opacity-70">Forgot password?</Link></div>
        <button className="btn btn-primary w-full" disabled={submitting}>
          {submitting && <span className="loading loading-spinner loading-sm" />} Sign in
        </button>
      </form>
      <p className="mt-6 text-center text-sm opacity-70">
        New to ChatX? <Link to="/register" className="link link-primary font-medium">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
