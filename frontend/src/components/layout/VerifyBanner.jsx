import { useState } from 'react';
import { MailWarning, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../services/api';

export default function VerifyBanner() {
  const { user } = useAuth();
  const toast = useToast();
  const [hidden, setHidden] = useState(false);
  const [sending, setSending] = useState(false);
  if (!user || user.isVerified || hidden) return null;

  const resend = async () => {
    setSending(true);
    try {
      await authApi.resendVerification();
      toast.success(`Verification email sent to ${user.email}`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex items-center gap-2 bg-warning/15 px-4 py-2 text-sm" role="status">
      <MailWarning className="size-4 shrink-0 text-warning" />
      <p className="flex-1">Please verify your email address ({user.email}).</p>
      <button className="btn btn-xs btn-warning" onClick={resend} disabled={sending}>{sending && <span className="loading loading-spinner loading-xs" />} Resend link</button>
      <button className="btn btn-ghost btn-xs btn-circle" onClick={() => setHidden(true)} aria-label="Dismiss"><X className="size-3.5" /></button>
    </div>
  );
}
