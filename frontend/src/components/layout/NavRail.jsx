import { NavLink, useNavigate } from 'react-router-dom';
import { MessageCircle, Phone, UserRound, Settings, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChannels } from '../../context/ChannelsContext';
import { useSettings } from '../../context/SettingsContext';
import { useConfirm } from '../../context/ConfirmContext';
import Avatar from '../common/Avatar';
import Logo from '../common/Logo';

const items = [
  { to: '/', icon: MessageCircle, label: 'Chats', end: true },
  { to: '/calls', icon: Phone, label: 'Calls' },
  { to: '/profile', icon: UserRound, label: 'Profile' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function NavRail({ className = '' }) {
  const { user, logout } = useAuth();
  const { totalUnread } = useChannels();
  const { settings, toggleTheme } = useSettings();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const onLogout = async () => {
    if (await confirm({ title: 'Log out of ChatX?', message: 'You will stop receiving messages and calls on this device.', confirmText: 'Log out', danger: true })) {
      await logout();
      navigate('/login');
    }
  };

  const linkCls = ({ isActive }) =>
    `relative flex flex-col items-center justify-center gap-1 rounded-xl p-2.5 transition-colors md:size-12 ${
      isActive ? 'bg-primary/15 text-primary' : 'opacity-70 hover:bg-base-content/5 hover:opacity-100'
    }`;

  return (
    <nav aria-label="Main" className={`flex items-center bg-base-100 md:w-[72px] md:flex-col md:border-r md:border-base-300 md:py-4 ${className}`}>
      <div className="hidden md:mb-6 md:block"><Logo withText={false} /></div>
      <div className="flex flex-1 justify-around md:flex-none md:flex-col md:gap-2">
        {items.map(({ to, icon: Icon, label, end }) => (
          <NavLink key={to} to={to} end={end} className={linkCls} aria-label={label} title={label}>
            <Icon className="size-5" />
            <span className="text-[10px] font-medium md:hidden">{label}</span>
            {to === '/' && totalUnread > 0 && (
              <span className="badge badge-primary badge-xs absolute top-1 right-1 h-4 min-w-4 px-1 text-[10px]">{totalUnread > 99 ? '99+' : totalUnread}</span>
            )}
          </NavLink>
        ))}
      </div>
      <div className="hidden md:mt-auto md:flex md:flex-col md:items-center md:gap-2">
        <button className="btn btn-ghost btn-square" onClick={toggleTheme} aria-label="Toggle theme" title="Toggle theme">
          {settings.theme === 'chatx-dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </button>
        <button className="btn btn-ghost btn-square text-error" onClick={onLogout} aria-label="Log out" title="Log out">
          <LogOut className="size-5" />
        </button>
        <NavLink to="/profile" aria-label="Your profile" className="mt-2"><Avatar user={user} size="sm" online /></NavLink>
      </div>
    </nav>
  );
}
