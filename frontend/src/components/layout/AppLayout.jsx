import { Outlet, useLocation } from 'react-router-dom';
import { Chat } from 'stream-chat-react';
import { AlertTriangle } from 'lucide-react';
import NavRail from './NavRail';
import Sidebar from './Sidebar';
import VerifyBanner from './VerifyBanner';
import FullScreenLoader from '../common/FullScreenLoader';
import EmptyState from '../common/EmptyState';
import { useStream } from '../../context/StreamContext';
import { useSettings } from '../../context/SettingsContext';
import { ChannelsProvider } from '../../context/ChannelsContext';
import { CallProvider } from '../../context/CallContext';
import { useAuth } from '../../context/AuthContext';

export default function AppLayout() {
  const { chatClient, error } = useStream();
  const { settings } = useSettings();
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const inChat = pathname.startsWith('/chat/');

  if (error) {
    return (
      <div className="flex h-dvh items-center justify-center bg-base-200">
        <EmptyState
          icon={AlertTriangle}
          title="Couldn't connect to ChatX"
          message={`${error}. Check your connection and that the server's Stream API keys are configured.`}
          action={<div className="flex gap-2"><button className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>Retry</button><button className="btn btn-ghost btn-sm" onClick={logout}>Log out</button></div>}
        />
      </div>
    );
  }
  if (!chatClient) return <FullScreenLoader />;

  return (
    <Chat client={chatClient} theme={settings.theme === 'chatx-dark' ? 'str-chat__theme-dark' : 'str-chat__theme-light'}>
      <ChannelsProvider>
        <CallProvider>
          <div className="flex h-dvh flex-col overflow-hidden md:flex-row md:p-3 lg:p-4">
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-base-100 md:flex-row md:rounded-box md:shadow-xl md:ring-1 md:ring-base-content/5">
              <NavRail className={`order-last border-t border-base-300 px-2 py-1 md:order-first md:px-0 ${inChat ? 'hidden md:flex' : ''}`} />
              <Sidebar className={`${isHome ? 'flex' : 'hidden'} md:flex`} />
              <main className={`${isHome ? 'hidden' : 'flex'} min-w-0 flex-1 flex-col md:flex`}>
                <VerifyBanner />
                <Outlet />
              </main>
            </div>
          </div>
        </CallProvider>
      </ChannelsProvider>
    </Chat>
  );
}
