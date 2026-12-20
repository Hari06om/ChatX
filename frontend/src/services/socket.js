import { io } from 'socket.io-client';
import { SOCKET_URL } from './api';

export const createSocket = () =>
  io(SOCKET_URL, { withCredentials: true, transports: ['websocket', 'polling'], reconnectionDelayMax: 5000 });
