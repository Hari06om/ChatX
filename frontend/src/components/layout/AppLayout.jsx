import { Outlet, useLocation } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import NavRail from './NavRail';
import Sidebar from './Sidebar';
import CallOverlay from '../calls/CallOverlay';
import IncomingCallModal from '../calls/IncomingCallModal';
import { useSocket } from '../../context/SocketContext';

export default function AppLayout() {
  const { pathname } = useLocation();
  const { socket, connected } = useSocket();
  const isHome = pathname === '/';
  const inChat = pathname.startsWith('/chat/');

  return (
    <div className="flex h-dvh flex-col overflow-hidden md:flex-row md:p-3 lg:p-4">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-base-100 md:flex-row md:rounded-box md:shadow-xl md:ring-1 md:ring-base-content/5">
        <NavRail className={`order-last border-t border-base-300 px-2 py-1 md:order-first md:px-0 ${inChat ? 'hidden md:flex' : ''}`} />
        {/* Conversations: always on desktop, only on home on mobile */}
        <Sidebar className={`${isHome ? 'flex' : 'hidden'} md:flex`} />
        <main className={`${isHome ? 'hidden' : 'flex'} min-w-0 flex-1 flex-col md:flex`}>
          {socket && !connected && (
            <div className="flex items-center justify-center gap-2 bg-warning px-3 py-1.5 text-xs font-medium text-warning-content">
              <WifiOff className="size-3.5" /> Reconnecting to ChatX…
            </div>
          )}
          <Outlet />
        </main>
      </div>
      <IncomingCallModal />
      <CallOverlay />
    </div>
  );
}
