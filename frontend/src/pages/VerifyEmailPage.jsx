import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, XCircle } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { user, setUser } = useAuth();
  const [state, setState] = useState({ status: 'loading', message: '' });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // tokens are single-use: don't submit twice under StrictMode
    ran.current = true;
    authApi
      .verifyEmail(token)
      .then(() => {
        setState({ status: 'ok' });
        if (user) setUser({ ...user, isVerified: true });
      })
      .catch((e) => setState({ status: 'error', message: e.message }));
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AuthLayout title="Email verification" subtitle="">
      {state.status === 'loading' && <div className="flex justify-center p-6"><span className="loading loading-spinner loading-lg text-primary" /></div>}
      {state.status === 'ok' && (
        <div className="space-y-4 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-success/15 text-success"><BadgeCheck className="size-7" /></div>
          <p className="font-medium">Your email is verified. Thanks!</p>
          <Link to="/" className="btn btn-primary w-full">{user ? 'Back to ChatX' : 'Sign in'}</Link>
        </div>
      )}
      {state.status === 'error' && (
        <div className="space-y-4 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-error/15 text-error"><XCircle className="size-7" /></div>
          <p>{state.message}</p>
          <p className="text-sm opacity-60">{user ? 'You can send a new link from the banner in the app.' : 'Sign in to request a new link.'}</p>
          <Link to="/" className="btn btn-primary w-full">{user ? 'Back to ChatX' : 'Sign in'}</Link>
        </div>
      )}
    </AuthLayout>
  );
}
