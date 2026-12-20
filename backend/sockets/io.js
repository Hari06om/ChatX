// Holds the Socket.IO server instance and presence map so services can emit events.
let io = null;
const onlineUsers = new Map(); // userId -> Set<socketId>

export const setIO = (instance) => (io = instance);
export const getIO = () => io;
export const userRoom = (userId) => `user:${userId}`;
export const emitToUser = (userId, event, payload) => io?.to(userRoom(String(userId))).emit(event, payload);

export function addOnline(userId, socketId) {
  const set = onlineUsers.get(userId) || new Set();
  const first = set.size === 0;
  set.add(socketId);
  onlineUsers.set(userId, set);
  return first;
}
export function removeOnline(userId, socketId) {
  const set = onlineUsers.get(userId);
  if (!set) return true;
  set.delete(socketId);
  if (set.size === 0) {
    onlineUsers.delete(userId);
    return true;
  }
  return false;
}
export const isOnline = (userId) => onlineUsers.has(String(userId));
export const onlineUserIds = () => [...onlineUsers.keys()];
