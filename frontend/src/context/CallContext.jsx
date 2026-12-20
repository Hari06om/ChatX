import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { StreamVideo, StreamCall, useCalls, useCallStateHooks, CallingState } from '@stream-io/video-react-sdk';
import { useStream } from './StreamContext';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';
import { callApi } from '../services/api';
import IncomingCall from '../components/calls/IncomingCall';
import OutgoingCall from '../components/calls/OutgoingCall';
import ActiveCall from '../components/calls/ActiveCall';

const CallContext = createContext(null);
const LIVE = [CallingState.JOINED, CallingState.JOINING, CallingState.RECONNECTING, CallingState.MIGRATING, CallingState.OFFLINE];

export function mediaErrorMessage(err, audioOnly) {
  const device = audioOnly ? 'microphone' : 'camera and microphone';
  if (err?.name === 'NotAllowedError') return `Permission to use your ${device} was denied. Allow access in your browser settings.`;
  if (err?.name === 'NotFoundError') return `No ${device} was found on this device.`;
  return err?.message || 'Could not start the call';
}

/**
 * Records call history from the call's own state stream. Subscribing outside React matters:
 * the SDK removes a call from useCalls() as soon as it is left, unmounting its components.
 */
function trackCall(call, toast) {
  let joined = false;
  const sub = call.state.callingState$.subscribe((state) => {
    if (state === CallingState.JOINED && !joined) {
      joined = true;
      callApi.update(call.id, 'join').catch(() => {});
    }
    if (state === CallingState.LEFT) {
      if (joined) callApi.update(call.id, 'end').catch(() => {});
      else if (call.isCreatedByMe) {
        callApi.update(call.id, 'missed').catch(() => {});
        toast.info('No answer');
      }
      // unsubscribe asynchronously: the subscription may still be initialising
      setTimeout(() => sub.unsubscribe(), 0);
    }
  });
}

/** Picks the right screen for one call; ends 1-to-1 calls when the other person hangs up. */
function CallSurface() {
  const { useCallCallingState, useParticipantCount, useCallCustomData } = useCallStateHooks();
  const callingState = useCallCallingState();
  const participantCount = useParticipantCount();
  const custom = useCallCustomData();
  const { call } = useCallSurface();
  const peak = useRef(0);
  const toast = useToast();

  useEffect(() => {
    peak.current = Math.max(peak.current, participantCount);
    if (!custom?.isGroup && peak.current >= 2 && participantCount < 2 && callingState === CallingState.JOINED) {
      toast.info('Call ended');
      call.leave().catch(() => {});
    }
  }, [participantCount]); // eslint-disable-line react-hooks/exhaustive-deps

  if (callingState === CallingState.RINGING) return call.isCreatedByMe ? <OutgoingCall /> : <IncomingCall />;
  if (LIVE.includes(callingState)) return <ActiveCall />;
  return null;
}

const SurfaceContext = createContext(null);
const useCallSurface = () => useContext(SurfaceContext);

function CallManager({ children, client }) {
  const calls = useCalls();
  const { user } = useAuth();
  const toast = useToast();
  const tracked = useRef(new Set());

  useEffect(() => {
    for (const call of calls) {
      if (tracked.current.has(call.cid)) continue;
      tracked.current.add(call.cid);
      trackCall(call, toast);
    }
  }, [calls, toast]);

  const startCall = useCallback(
    async ({ members, callType, channelCid, isGroup, title }) => {
      const busy = calls.some((c) => [CallingState.RINGING, ...LIVE].includes(c.state.callingState));
      if (busy) return toast.warning('You are already in a call');
      const audioOnly = callType === 'audio';
      const call = client.call('default', crypto.randomUUID());
      try {
        if (audioOnly) await call.camera.disable();
        else await call.camera.enable();
        await call.microphone.enable();
      } catch (e) {
        return toast.error(mediaErrorMessage(e, audioOnly));
      }
      try {
        const memberIds = members.map((m) => m.id);
        await call.getOrCreate({
          ring: true,
          video: !audioOnly,
          data: {
            members: [{ user_id: user._id }, ...memberIds.map((user_id) => ({ user_id }))],
            custom: { audioOnly, isGroup: Boolean(isGroup), channelCid, title },
          },
        });
        await callApi.create({ streamCallId: call.id, callType, memberIds, channelCid, isGroup: Boolean(isGroup) });
      } catch (e) {
        call.leave().catch(() => {});
        toast.error(e.message || 'Could not start the call');
      }
    },
    [client, calls, toast, user._id]
  );

  return (
    <CallContext.Provider value={{ startCall, inCall: calls.some((c) => [CallingState.RINGING, ...LIVE].includes(c.state.callingState)) }}>
      {children}
      {calls.map((call) => (
        <StreamCall key={call.cid} call={call}>
          <SurfaceContext.Provider value={{ call }}>
            <CallSurface />
          </SurfaceContext.Provider>
        </StreamCall>
      ))}
    </CallContext.Provider>
  );
}

export function CallProvider({ children }) {
  const { videoClient } = useStream();
  if (!videoClient) return <CallContext.Provider value={{ startCall: () => {}, inCall: false, unavailable: true }}>{children}</CallContext.Provider>;
  return (
    <StreamVideo client={videoClient}>
      <CallManager client={videoClient}>{children}</CallManager>
    </StreamVideo>
  );
}

export const useCall = () => useContext(CallContext);
