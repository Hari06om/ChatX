import { createContext, useContext, useEffect, useState } from 'react';
import { createSocket } from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(() => new Set());
  const [lastSeen, setLastSeen] = useState({}); // userId -> Date (live updates)

  useEffect(() => {
    if (!user) return;
    const s = createSocket();
    setSocket(s);
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('users:online', (ids) => setOnlineUsers(new Set(ids)));
    s.on('user:online', ({ userId }) => setOnlineUsers((prev) => new Set(prev).add(userId)));
    s.on('user:offline', ({ userId, lastSeen }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      setLastSeen((prev) => ({ ...prev, [userId]: lastSeen }));
    });
    return () => {
      s.removeAllListeners();
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [user?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const isOnline = (id) => onlineUsers.has(String(id));

  return (
    <SocketContext.Provider value={{ socket, connected, isOnline, lastSeen, onlineUsers }}>{children}</SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);

/** Subscribe to a socket event for the lifetime of the component. */
export function useSocketEvent(event, handler) {
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [socket, event, handler]);
}
