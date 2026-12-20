import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useSocket, useSocketEvent } from './SocketContext';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { callApi } from '../services/api';
import { startRingtone } from '../utils/sound';

const CallContext = createContext(null);
const FALLBACK_ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
const IDLE = { status: 'idle', callId: null, peer: null, callType: null, isCaller: false, connectedAt: null, reason: null };

function mediaErrorMessage(err, callType) {
  const device = callType === 'video' ? 'camera and microphone' : 'microphone';
  if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') return `Permission to use your ${device} was denied. Allow access in your browser settings and try again.`;
  if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError') return `No ${device} was found on this device.`;
  if (err?.name === 'NotReadableError') return `Your ${device} is being used by another application.`;
  if (!navigator.mediaDevices?.getUserMedia) return 'Calls need a secure context (HTTPS or localhost) and a modern browser.';
  return `Could not access your ${device}.`;
}

export function CallProvider({ children }) {
  const { socket } = useSocket();
  const { user } = useAuth();
  const toast = useToast();

  const [call, setCall] = useState(IDLE);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [facingMode, setFacingMode] = useState('user');
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [connectionState, setConnectionState] = useState('new');

  const callRef = useRef(IDLE);
  const pcRef = useRef(null);
  const localRef = useRef(null);
  const pendingIce = useRef([]);
  const iceServers = useRef(FALLBACK_ICE);
  const stopRing = useRef(null);
  const restartTimer = useRef(null);

  const patchCall = useCallback((patch) => {
    callRef.current = { ...callRef.current, ...patch };
    setCall(callRef.current);
  }, []);

  useEffect(() => {
    if (!user) return;
    callApi
      .iceServers()
      .then((d) => (iceServers.current = d.iceServers?.length ? d.iceServers : FALLBACK_ICE))
      .catch(() => {});
  }, [user]);

  const ring = useCallback((outgoing) => {
    stopRing.current?.();
    stopRing.current = startRingtone(outgoing);
  }, []);
  const silence = useCallback(() => {
    stopRing.current?.();
    stopRing.current = null;
  }, []);

  /** Releases camera/mic and closes the peer connection. Safe to call repeatedly. */
  const cleanup = useCallback(
    (reason) => {
      silence();
      clearTimeout(restartTimer.current);
      if (pcRef.current) {
        pcRef.current.ontrack = pcRef.current.onicecandidate = pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
        pcRef.current = null;
      }
      localRef.current?.getTracks().forEach((t) => t.stop());
      localRef.current = null;
      pendingIce.current = [];
      setLocalStream(null);
      setRemoteStream(null);
      setMicOn(true);
      setCameraOn(true);
      setFacingMode('user');
      setConnectionState('new');
      if (callRef.current.status !== 'idle') {
        patchCall({ status: 'ended', reason: reason || 'Call ended' });
        setTimeout(() => {
          if (callRef.current.status === 'ended') patchCall(IDLE);
        }, 1500);
      }
    },
    [patchCall, silence]
  );

  const getMedia = useCallback(async (callType, facing = 'user') => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: callType === 'video' ? { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } } : false,
    });
    localRef.current = stream;
    setLocalStream(stream);
    if (callType === 'video') {
      navigator.mediaDevices
        .enumerateDevices()
        .then((d) => setCanSwitchCamera(d.filter((x) => x.kind === 'videoinput').length > 1))
        .catch(() => {});
    }
    return stream;
  }, []);

  const createPeer = useCallback(() => {
    const pc = new RTCPeerConnection({ iceServers: iceServers.current, iceCandidatePoolSize: 4 });
    pcRef.current = pc;
    localRef.current?.getTracks().forEach((t) => pc.addTrack(t, localRef.current));
    const remote = new MediaStream();
    setRemoteStream(remote);

    pc.ontrack = (e) => {
      e.streams[0]?.getTracks().forEach((t) => !remote.getTracks().includes(t) && remote.addTrack(t));
      if (!e.streams[0] && !remote.getTracks().includes(e.track)) remote.addTrack(e.track);
      setRemoteStream(new MediaStream(remote.getTracks())); // new reference -> re-render
    };
    pc.onicecandidate = (e) => {
      if (e.candidate) socket?.emit('call:ice-candidate', { callId: callRef.current.callId, candidate: e.candidate.toJSON() });
    };
    pc.onconnectionstatechange = async () => {
      const state = pc.connectionState;
      setConnectionState(state);
      if (state === 'connected') {
        clearTimeout(restartTimer.current);
        if (!callRef.current.connectedAt) patchCall({ status: 'connected', connectedAt: Date.now() });
        else patchCall({ status: 'connected' });
      } else if (state === 'disconnected') {
        patchCall({ status: 'reconnecting' });
        // give the network a moment; then try an ICE restart (caller drives renegotiation)
        restartTimer.current = setTimeout(() => {
          if (pc.connectionState !== 'connected' && callRef.current.isCaller) restartIce();
        }, 3000);
      } else if (state === 'failed') {
        if (callRef.current.isCaller && !callRef.current.restarted) {
          patchCall({ restarted: true, status: 'reconnecting' });
          restartIce();
        } else {
          restartTimer.current = setTimeout(() => {
            if (pcRef.current?.connectionState === 'failed') {
              socket?.emit('call:end', { callId: callRef.current.callId, reason: 'Connection failed' });
              cleanup('Connection failed. If this keeps happening, a TURN server may be required on your network.');
            }
          }, 8000);
        }
      }
    };
    return pc;
  }, [socket, patchCall, cleanup]); // eslint-disable-line react-hooks/exhaustive-deps

  async function restartIce() {
    const pc = pcRef.current;
    if (!pc) return;
    try {
      const offer = await pc.createOffer({ iceRestart: true });
      await pc.setLocalDescription(offer);
      socket?.emit('call:offer', { callId: callRef.current.callId, sdp: pc.localDescription.toJSON() });
    } catch (e) {
      console.error('ICE restart failed', e);
    }
  }

  const flushIce = async () => {
    const pc = pcRef.current;
    for (const c of pendingIce.current.splice(0)) await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
  };

  // ---------- Public actions ----------
  const startCall = useCallback(
    async (peer, callType) => {
      if (!socket?.connected) return toast.error('You are offline. Reconnect to place a call.');
      if (callRef.current.status !== 'idle') return toast.warning('You are already in a call.');
      patchCall({ ...IDLE, status: 'connecting', peer, callType, isCaller: true });
      try {
        await getMedia(callType);
      } catch (e) {
        patchCall(IDLE);
        return toast.error(mediaErrorMessage(e, callType));
      }
      const res = await socket.timeout(10000).emitWithAck('call:initiate', { receiverId: peer._id, callType }).catch(() => ({ ok: false, error: 'Server did not respond' }));
      if (!res.ok) {
        cleanup();
        patchCall(IDLE);
        return toast.error(res.error || 'Could not start call');
      }
      patchCall({ callId: res.callId, status: 'ringing' });
      ring(true);
    },
    [socket, toast, patchCall, getMedia, cleanup, ring]
  );

  const acceptCall = useCallback(async () => {
    const { callId, callType } = callRef.current;
    silence();
    patchCall({ status: 'connecting' });
    try {
      await getMedia(callType);
    } catch (e) {
      toast.error(mediaErrorMessage(e, callType));
      socket.emit('call:reject', { callId });
      return cleanup('Could not access media devices');
    }
    createPeer(); // must exist before the caller's offer arrives
    const res = await socket.emitWithAck('call:accept', { callId });
    if (!res.ok) {
      toast.error(res.error || 'Call is no longer available');
      cleanup('Call unavailable');
    }
  }, [socket, toast, patchCall, getMedia, createPeer, cleanup, silence]);

  const rejectCall = useCallback(() => {
    socket?.emit('call:reject', { callId: callRef.current.callId });
    silence();
    patchCall(IDLE);
  }, [socket, silence, patchCall]);

  const endCall = useCallback(() => {
    if (callRef.current.callId) socket?.emit('call:end', { callId: callRef.current.callId });
    cleanup(callRef.current.status === 'ringing' ? 'Call cancelled' : 'Call ended');
  }, [socket, cleanup]);

  const toggleMic = useCallback(() => {
    const track = localRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  }, []);

  const toggleCamera = useCallback(() => {
    const track = localRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCameraOn(track.enabled);
  }, []);

  const switchCamera = useCallback(async () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    try {
      const old = localRef.current?.getVideoTracks()[0];
      old?.stop(); // some phones can't open two cameras at once
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: next } } }).catch(() =>
        navigator.mediaDevices.getUserMedia({ video: { facingMode: next } })
      );
      const track = s.getVideoTracks()[0];
      track.enabled = cameraOn;
      const sender = pcRef.current?.getSenders().find((x) => x.track?.kind === 'video' || x.track === old);
      await sender?.replaceTrack(track);
      if (old) localRef.current.removeTrack(old);
      localRef.current.addTrack(track);
      setLocalStream(new MediaStream(localRef.current.getTracks()));
      setFacingMode(next);
    } catch {
      toast.error('Could not switch camera on this device');
    }
  }, [facingMode, cameraOn, toast]);

  // ---------- Signalling handlers ----------
  useSocketEvent(
    'call:incoming',
    useCallback(
      ({ callId, caller, callType }) => {
        if (callRef.current.status !== 'idle') {
          socket?.emit('call:reject', { callId });
          return;
        }
        patchCall({ ...IDLE, status: 'incoming', callId, peer: caller, callType, isCaller: false });
        ring(false);
        if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(`Incoming ${callType} call`, { body: caller.name, tag: callId, requireInteraction: true });
        }
      },
      [socket, patchCall, ring]
    )
  );

  useSocketEvent(
    'call:accept',
    useCallback(
      async ({ callId }) => {
        if (callId !== callRef.current.callId) return;
        silence();
        patchCall({ status: 'connecting' });
        const pc = createPeer();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call:offer', { callId, sdp: pc.localDescription.toJSON() });
      },
      [socket, silence, patchCall, createPeer]
    )
  );

  useSocketEvent(
    'call:offer',
    useCallback(
      async ({ callId, sdp }) => {
        const pc = pcRef.current;
        if (!pc || callId !== callRef.current.callId) return;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          await flushIce();
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:answer', { callId, sdp: pc.localDescription.toJSON() });
        } catch (e) {
          console.error('offer handling failed', e);
        }
      },
      [socket]
    )
  );

  useSocketEvent(
    'call:answer',
    useCallback(async ({ callId, sdp }) => {
      const pc = pcRef.current;
      if (!pc || callId !== callRef.current.callId) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushIce();
      } catch (e) {
        console.error('answer handling failed', e);
      }
    }, [])
  );

  useSocketEvent(
    'call:ice-candidate',
    useCallback(async ({ callId, candidate }) => {
      const pc = pcRef.current;
      if (callId !== callRef.current.callId || !candidate) return;
      if (pc?.remoteDescription) await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      else pendingIce.current.push(candidate);
    }, [])
  );

  useSocketEvent(
    'call:reject',
    useCallback(
      ({ callId }) => {
        if (callId !== callRef.current.callId) return;
        toast.info(`${callRef.current.peer?.name || 'User'} declined the call`);
        cleanup('Call declined');
      },
      [toast, cleanup]
    )
  );

  useSocketEvent(
    'call:end',
    useCallback(
      ({ callId, reason }) => {
        if (callId !== callRef.current.callId) return;
        if (callRef.current.status === 'incoming') {
          silence();
          return patchCall(IDLE);
        }
        cleanup(reason || 'Call ended');
      },
      [cleanup, silence, patchCall]
    )
  );

  useSocketEvent(
    'call:missed',
    useCallback(
      ({ callId, caller, callType, reason }) => {
        if (callId === callRef.current.callId) {
          if (callRef.current.isCaller) {
            toast.info(reason || 'No answer');
            cleanup('No answer');
          } else {
            silence();
            toast.warning(`Missed ${callRef.current.callType} call from ${callRef.current.peer?.name}`);
            patchCall(IDLE);
          }
        } else if (caller) {
          toast.warning(`Missed ${callType} call from ${caller.name}`);
        }
      },
      [toast, cleanup, silence, patchCall]
    )
  );

  // If the signalling socket drops mid-call, the server ends the call; mirror that locally.
  useEffect(() => {
    if (!socket) return;
    const onDisconnect = () => {
      if (callRef.current.status !== 'idle' && callRef.current.status !== 'ended') cleanup('Connection to server lost');
    };
    socket.on('disconnect', onDisconnect);
    return () => socket.off('disconnect', onDisconnect);
  }, [socket, cleanup]);

  // End the call if the tab is closed.
  useEffect(() => {
    const onUnload = () => callRef.current.callId && socket?.emit('call:end', { callId: callRef.current.callId });
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [socket]);

  return (
    <CallContext.Provider
      value={{
        call, localStream, remoteStream, micOn, cameraOn, facingMode, canSwitchCamera, connectionState,
        startCall, acceptCall, rejectCall, endCall, toggleMic, toggleCamera, switchCamera,
      }}
    >
      {children}
    </CallContext.Provider>
  );
}

export const useCall = () => useContext(CallContext);
