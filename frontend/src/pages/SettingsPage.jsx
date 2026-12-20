import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Moon, Sun, Volume2, KeyRound, LogOut, Keyboard, Eye } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import PageHeader from '../components/layout/PageHeader';
import PasswordInput from '../components/common/PasswordInput';
import { playMessageSound } from '../utils/sound';

function Row({ icon: Icon, title, description, children }) {
  return (
    <div className="flex items-center gap-4 py-4">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></div>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        {description && <p className="text-sm opacity-60">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { settings, update } = useSettings();
  const { logout, updateProfile } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const toggleDesktop = async (on) => {
    if (!on) return update({ desktopNotifications: false });
    if (!('Notification' in window)) return toast.error('This browser does not support notifications');
    const perm = await Notification.requestPermission();
    if (perm === 'granted') update({ desktopNotifications: true });
    else toast.warning('Notifications are blocked. Enable them in your browser settings.');
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match');
    const fd = new FormData();
    fd.append('currentPassword', pw.currentPassword);
    fd.append('newPassword', pw.newPassword);
    setSaving(true);
    try {
      await updateProfile(fd);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onLogout = async () => {
    if (await confirm({ title: 'Log out of ChatX?', confirmText: 'Log out', danger: true })) {
      await logout();
      navigate('/login');
    }
  };

  const dark = settings.theme === 'chatx-dark';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title="Settings" subtitle="Account and app preferences" />
      <div className="scroll-thin flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-8 animate-fade-in">
          <section className="rounded-box bg-base-200 px-5">
            <h2 className="pt-4 text-xs font-semibold tracking-wide uppercase opacity-50">Appearance</h2>
            <Row icon={dark ? Moon : Sun} title="Dark mode" description="Easier on the eyes at night">
              <input type="checkbox" className="toggle toggle-primary" checked={dark} onChange={(e) => update({ theme: e.target.checked ? 'chatx-dark' : 'chatx-light' })} aria-label="Dark mode" />
            </Row>
          </section>

          <section className="divide-y divide-base-300 rounded-box bg-base-200 px-5">
            <h2 className="pt-4 pb-1 text-xs font-semibold tracking-wide uppercase opacity-50">Notifications</h2>
            <Row icon={Volume2} title="Message sounds" description="Play a sound for new messages">
              <input type="checkbox" className="toggle toggle-primary" checked={settings.sound} onChange={(e) => { update({ sound: e.target.checked }); if (e.target.checked) playMessageSound(); }} aria-label="Message sounds" />
            </Row>
            <Row icon={Bell} title="Desktop notifications" description="Get notified when ChatX is in the background">
              <input type="checkbox" className="toggle toggle-primary" checked={settings.desktopNotifications} onChange={(e) => toggleDesktop(e.target.checked)} aria-label="Desktop notifications" />
            </Row>
            <Row icon={Eye} title="Message previews" description="Show message text in notifications">
              <input type="checkbox" className="toggle toggle-primary" checked={settings.showPreviews} onChange={(e) => update({ showPreviews: e.target.checked })} aria-label="Message previews" />
            </Row>
          </section>

          <section className="rounded-box bg-base-200 px-5">
            <h2 className="pt-4 text-xs font-semibold tracking-wide uppercase opacity-50">Chats</h2>
            <Row icon={Keyboard} title="Enter to send" description="Shift + Enter always adds a new line">
              <input type="checkbox" className="toggle toggle-primary" checked={settings.enterToSend} onChange={(e) => update({ enterToSend: e.target.checked })} aria-label="Enter to send" />
            </Row>
          </section>

          <section className="rounded-box bg-base-200 p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><KeyRound className="size-4" /> Change password</h2>
            <form onSubmit={changePassword} className="space-y-3">
              <PasswordInput name="currentPassword" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} placeholder="Current password" />
              <PasswordInput name="newPassword" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} placeholder="New password" autoComplete="new-password" />
              <PasswordInput name="confirm" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} placeholder="Confirm new password" autoComplete="new-password" />
              <div className="flex justify-end"><button className="btn btn-primary" disabled={saving}>{saving && <span className="loading loading-spinner loading-sm" />} Update password</button></div>
            </form>
          </section>

          <section className="rounded-box border border-error/30 p-5">
            <button onClick={onLogout} className="btn btn-error btn-outline w-full"><LogOut className="size-4" /> Log out</button>
          </section>
        </div>
      </div>
    </div>
  );
}
