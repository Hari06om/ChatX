import mongoose from 'mongoose';
import User from '../models/User.js';
import { createCall, finalizeCall, markCallStarted } from '../services/callService.js';
import { emitToUser, isOnline } from './io.js';

const RING_TIMEOUT_MS = 30_000;
const activeCalls = new Map(); // callId -> { callId, callerId, receiverId, callType, state, callerSocket, receiverSocket, timer }
const userCall = new Map(); // userId -> callId

const reply = (ack, payload) => typeof ack === 'function' && ack(payload);

async function closeCall(io, call, status, { notify = [], event = 'call:end', reason } = {}) {
  clearTimeout(call.timer);
  activeCalls.delete(call.callId);
  if (userCall.get(call.callerId) === call.callId) userCall.delete(call.callerId);
  if (userCall.get(call.receiverId) === call.callId) userCall.delete(call.receiverId);
  const record = await finalizeCall(call.callId, status).catch((e) => console.error('finalizeCall', e));
  const payload = { callId: call.callId, status: record?.status, duration: record?.duration || 0, reason };
  for (const uid of notify) emitToUser(uid, event, payload);
  return payload;
}

export function registerCallHandlers(io, socket) {
  const me = socket.data.user;
  const userId = me._id;

  /** Returns the active call if this socket's user belongs to it, plus the peer id. */
  function getOwnCall(callId) {
    const call = activeCalls.get(String(callId));
    if (!call) return null;
    if (call.callerId === userId) return { call, peerId: call.receiverId, role: 'caller' };
    if (call.receiverId === userId) return { call, peerId: call.callerId, role: 'receiver' };
    return null;
  }

  // Relays signalling only to the specific socket that owns the other side of the call.
  function relay(event, { callId, ...data } = {}) {
    const own = getOwnCall(callId);
    if (!own || own.call.state !== 'accepted') return;
    const target = own.role === 'caller' ? own.call.receiverSocket : own.call.callerSocket;
    if (target) io.to(target).emit(event, { callId, from: userId, ...data });
  }

  socket.on('call:initiate', async ({ receiverId, callType } = {}, ack) => {
    try {
      if (!['audio', 'video'].includes(callType)) return reply(ack, { ok: false, error: 'Invalid call type' });
      if (!mongoose.isValidObjectId(receiverId) || receiverId === userId)
        return reply(ack, { ok: false, error: 'Invalid receiver' });
      const receiver = await User.findById(receiverId).select('name profilePicture').lean();
      if (!receiver) return reply(ack, { ok: false, error: 'User not found' });
      if (userCall.has(userId)) return reply(ack, { ok: false, error: 'You are already in a call' });

      const record = await createCall(userId, receiverId, callType);
      const callId = String(record._id);

      if (!isOnline(receiverId)) {
        await finalizeCall(callId, 'missed');
        emitToUser(receiverId, 'call:missed', { callId, caller: me, callType });
        return reply(ack, { ok: false, error: `${receiver.name} is offline`, callId, status: 'missed' });
      }
      if (userCall.has(receiverId)) {
        await finalizeCall(callId, 'missed');
        emitToUser(receiverId, 'call:missed', { callId, caller: me, callType });
        return reply(ack, { ok: false, error: `${receiver.name} is on another call`, callId, status: 'busy' });
      }

      const call = { callId, callerId: userId, receiverId, callType, state: 'ringing', callerSocket: socket.id, receiverSocket: null };
      call.timer = setTimeout(() => {
        if (activeCalls.get(callId)?.state === 'ringing')
          closeCall(io, call, 'missed', { notify: [userId, receiverId], event: 'call:missed', reason: 'No answer' });
      }, RING_TIMEOUT_MS);
      activeCalls.set(callId, call);
      userCall.set(userId, callId);
      userCall.set(receiverId, callId);

      emitToUser(receiverId, 'call:incoming', { callId, caller: me, callType });
      reply(ack, { ok: true, callId, receiver: { _id: receiverId, ...receiver } });
    } catch (err) {
      console.error('call:initiate', err);
      reply(ack, { ok: false, error: 'Could not start call' });
    }
  });

  socket.on('call:accept', async ({ callId } = {}, ack) => {
    const own = getOwnCall(callId);
    if (!own || own.role !== 'receiver' || own.call.state !== 'ringing')
      return reply(ack, { ok: false, error: 'Call is no longer available' });
    const { call } = own;
    clearTimeout(call.timer);
    call.state = 'accepted';
    call.receiverSocket = socket.id;
    await markCallStarted(call.callId);
    // stop ringing on the receiver's other tabs/devices
    socket.to(`user:${userId}`).emit('call:end', { callId: call.callId, reason: 'Answered on another device' });
    io.to(call.callerSocket).emit('call:accept', { callId: call.callId });
    reply(ack, { ok: true });
  });

  socket.on('call:reject', async ({ callId } = {}, ack) => {
    const own = getOwnCall(callId);
    if (!own || own.role !== 'receiver' || own.call.state !== 'ringing') return reply(ack, { ok: false });
    await closeCall(io, own.call, 'rejected', { notify: [own.call.callerId], event: 'call:reject' });
    socket.to(`user:${userId}`).emit('call:end', { callId: own.call.callId, reason: 'Declined' });
    reply(ack, { ok: true });
  });

  socket.on('call:end', async ({ callId, reason } = {}, ack) => {
    const own = getOwnCall(callId);
    if (!own) return reply(ack, { ok: false });
    const wasRinging = own.call.state === 'ringing';
    const result = await closeCall(io, own.call, wasRinging ? 'missed' : 'ended', {
      notify: [own.peerId],
      event: wasRinging ? 'call:missed' : 'call:end',
      reason: typeof reason === 'string' ? reason.slice(0, 100) : undefined,
    });
    reply(ack, { ok: true, ...result });
  });

  socket.on('call:offer', (data) => relay('call:offer', data));
  socket.on('call:answer', (data) => relay('call:answer', data));
  socket.on('call:ice-candidate', (data) => relay('call:ice-candidate', data));

  socket.on('disconnect', () => {
    const callId = userCall.get(userId);
    const own = callId && getOwnCall(callId);
    if (!own) return;
    const { call } = own;
    const boundSocket = own.role === 'caller' ? call.callerSocket : call.receiverSocket;
    // receiver still ringing on another tab: keep the call alive
    if (own.role === 'receiver' && call.state === 'ringing' && isOnline(userId)) return;
    if (boundSocket && boundSocket !== socket.id) return;
    closeCall(io, call, call.state === 'ringing' ? 'missed' : 'ended', {
      notify: [own.peerId],
      event: call.state === 'ringing' ? 'call:missed' : 'call:end',
      reason: 'Peer disconnected',
    });
  });
}
