import { useEffect, useState } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, SwitchCamera, Minimize2, Maximize2 } from 'lucide-react';
import { useCall } from '../../context/CallContext';
import Avatar from '../common/Avatar';
import MediaView from './MediaView';
import { formatDuration } from '../../utils/format';

const STATUS_TEXT = {
  connecting: 'Connecting…',
  ringing: 'Ringing…',
  reconnecting: 'Reconnecting…',
  ended: 'Call ended',
};

function useDuration(connectedAt) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!connectedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [connectedAt]);
  return connectedAt ? (now - connectedAt) / 1000 : 0;
}

function ControlButton({ onClick, active = true, danger, label, children }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`btn btn-circle btn-lg border-0 ${danger ? 'btn-error' : active ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-white text-neutral hover:bg-white/90'}`}
    >
      {children}
    </button>
  );
}

export default function CallOverlay() {
  const { call, localStream, remoteStream, micOn, cameraOn, canSwitchCamera, endCall, toggleMic, toggleCamera, switchCamera } = useCall();
  const [minimized, setMinimized] = useState(false);
  const duration = useDuration(call.connectedAt);
  const visible = !['idle', 'incoming'].includes(call.status);

  useEffect(() => {
    if (call.status === 'idle') setMinimized(false);
  }, [call.status]);

  if (!visible) return null;
  const video = call.callType === 'video';
  const hasRemoteVideo = video && remoteStream?.getVideoTracks().some((t) => t.readyState === 'live');
  const showRemoteVideo = hasRemoteVideo && call.status !== 'ringing';
  const statusText = call.status === 'connected' ? formatDuration(duration) : call.status === 'ended' ? call.reason || STATUS_TEXT.ended : STATUS_TEXT[call.status];

  if (minimized) {
    return (
      <div className="fixed right-4 bottom-20 z-[55] flex items-center gap-3 rounded-full bg-neutral py-2 pr-2 pl-3 text-neutral-content shadow-2xl md:bottom-6 animate-pop">
        <MediaView stream={remoteStream} kind="audio" />
        <Avatar user={call.peer} size="xs" />
        <div className="text-sm">
          <p className="font-semibold leading-tight">{call.peer?.name}</p>
          <p className="text-xs opacity-70">{statusText}</p>
        </div>
        <button className="btn btn-circle btn-sm btn-ghost" onClick={() => setMinimized(false)} aria-label="Expand call"><Maximize2 className="size-4" /></button>
        <button className="btn btn-circle btn-sm btn-error" onClick={endCall} aria-label="End call"><PhoneOff className="size-4" /></button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[55] flex flex-col overflow-hidden bg-neutral-950 text-white animate-fade-in" role="dialog" aria-label={`${call.callType} call with ${call.peer?.name}`}>
      {/* remote media */}
      {showRemoteVideo ? (
        <MediaView stream={remoteStream} className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <MediaView stream={remoteStream} kind="audio" />
          <div className="absolute inset-0 bg-gradient-to-br from-primary/40 via-neutral-950 to-secondary/30" />
        </>
      )}

      {/* header */}
      <div className="relative z-10 flex items-start justify-between bg-gradient-to-b from-black/60 to-transparent p-4 sm:p-6">
        <div className="flex items-center gap-3">
          {showRemoteVideo && <Avatar user={call.peer} size="sm" />}
          {showRemoteVideo && (
            <div>
              <p className="font-semibold">{call.peer?.name}</p>
              <p className="text-sm opacity-80">{statusText}</p>
            </div>
          )}
        </div>
        <button className="btn btn-circle btn-ghost text-white" onClick={() => setMinimized(true)} aria-label="Minimize call"><Minimize2 className="size-5" /></button>
      </div>

      {/* centre info when no remote video */}
      {!showRemoteVideo && (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <div className={`rounded-full ${call.status === 'ringing' ? 'ring-pulse' : ''}`}><Avatar user={call.peer} size="xl" /></div>
          <h2 className="text-3xl font-bold">{call.peer?.name}</h2>
          <p className={`text-lg ${call.status === 'reconnecting' ? 'text-warning' : 'opacity-80'}`}>{statusText}</p>
          {video && call.status === 'connected' && !hasRemoteVideo && <p className="text-sm opacity-60">Camera is off</p>}
        </div>
      )}
      {showRemoteVideo && call.status === 'reconnecting' && (
        <div className="relative z-10 mx-auto mt-4 rounded-full bg-warning px-4 py-1 text-sm font-medium text-warning-content">Reconnecting…</div>
      )}
      {showRemoteVideo && <div className="flex-1" />}

      {/* local preview */}
      {video && localStream && (
        <div className="absolute right-4 bottom-32 z-20 aspect-[3/4] w-28 overflow-hidden rounded-2xl bg-neutral shadow-2xl ring-2 ring-white/20 sm:w-40 md:bottom-36 md:w-48">
          {cameraOn ? <MediaView stream={localStream} muted mirror className="size-full object-cover" /> : (
            <div className="grid size-full place-items-center"><VideoOff className="size-6 opacity-60" /></div>
          )}
        </div>
      )}

      {/* controls */}
      <div className="relative z-10 flex justify-center gap-4 bg-gradient-to-t from-black/70 to-transparent px-4 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))] sm:gap-6">
        <ControlButton onClick={toggleMic} active={micOn} label={micOn ? 'Mute microphone' : 'Unmute microphone'}>
          {micOn ? <Mic /> : <MicOff />}
        </ControlButton>
        {video && (
          <ControlButton onClick={toggleCamera} active={cameraOn} label={cameraOn ? 'Turn camera off' : 'Turn camera on'}>
            {cameraOn ? <Video /> : <VideoOff />}
          </ControlButton>
        )}
        {video && canSwitchCamera && (
          <ControlButton onClick={switchCamera} label="Switch camera"><SwitchCamera /></ControlButton>
        )}
        <ControlButton onClick={endCall} danger label="End call"><PhoneOff /></ControlButton>
      </div>
    </div>
  );
}
