import { Server } from 'socket.io';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { COOKIE_NAME, parseCookie, verifyToken } from '../utils/token.js';
import { setIO, userRoom, addOnline, removeOnline, onlineUserIds } from './io.js';
import { registerChatHandlers } from './chatHandlers.js';
import { registerCallHandlers } from './callHandlers.js';

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.clientUrls, credentials: true },
    maxHttpBufferSize: 1e6,
  });
  setIO(io);

  // JWT authentication: HTTP-only cookie first, auth.token as fallback
  io.use(async (socket, next) => {
    try {
      const token = parseCookie(socket.handshake.headers.cookie, COOKIE_NAME) || socket.handshake.auth?.token;
      if (!token) return next(new Error('Unauthorized'));
      const { id } = verifyToken(token);
      const user = await User.findById(id).select('name profilePicture').lean();
      if (!user) return next(new Error('Unauthorized'));
      socket.data.user = { _id: String(user._id), name: user.name, profilePicture: user.profilePicture };
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.data.user._id;
    socket.join(userRoom(userId));

    if (addOnline(userId, socket.id)) {
      await User.updateOne({ _id: userId }, { status: 'online' });
      socket.broadcast.emit('user:online', { userId });
    }
    socket.emit('users:online', onlineUserIds());

    registerChatHandlers(io, socket);
    registerCallHandlers(io, socket);

    socket.on('disconnect', async () => {
      if (removeOnline(userId, socket.id)) {
        const lastSeen = new Date();
        await User.updateOne({ _id: userId }, { status: 'offline', lastSeen }).catch(() => {});
        io.emit('user:offline', { userId, lastSeen });
      }
    });
  });

  return io;
}
