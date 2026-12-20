import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MailCheck } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import { authApi } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Forgot your password?" subtitle="We'll email you a link to choose a new one">
      {sent ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-success/15 text-success"><MailCheck className="size-7" /></div>
          <p>If an account exists for <b>{email}</b>, a reset link is on its way. It expires in 30 minutes.</p>
          <p className="text-sm opacity-60">Didn't get it? Check your spam folder or <button className="link link-primary" onClick={() => setSent(false)}>try again</button>.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <div role="alert" className="alert alert-error alert-soft text-sm">{error}</div>}
          <label className="input input-bordered flex w-full items-center gap-2">
            <Mail className="size-4 opacity-50" />
            <input type="email" className="grow" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required autoFocus />
          </label>
          <button className="btn btn-primary w-full" disabled={submitting}>{submitting && <span className="loading loading-spinner loading-sm" />} Send reset link</button>
        </form>
      )}
      <p className="mt-6 text-center text-sm opacity-70"><Link to="/login" className="link link-primary font-medium">Back to sign in</Link></p>
    </AuthLayout>
  );
}
