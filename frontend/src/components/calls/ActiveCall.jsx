import { useEffect, useState } from 'react';
import {
  StreamTheme, SpeakerLayout, PaginatedGridLayout, CallParticipantsList, CallingState,
  ToggleAudioPublishingButton, ToggleVideoPublishingButton, ScreenShareButton,
  useCall as useStreamCall, useCallStateHooks,
} from '@stream-io/video-react-sdk';
import { PhoneOff, Users, LayoutGrid, PanelTop, Minimize2, Maximize2 } from 'lucide-react';
import { formatDuration } from '../../utils/format';

function useElapsed(running) {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  return (now - start) / 1000;
}

const STATUS = {
  [CallingState.JOINING]: 'Connecting…',
  [CallingState.RECONNECTING]: 'Reconnecting…',
  [CallingState.MIGRATING]: 'Reconnecting…',
  [CallingState.OFFLINE]: 'You are offline — waiting for network…',
};

export default function ActiveCall() {
  const call = useStreamCall();
  const { useCallCallingState, useParticipantCount, useCallCustomData, useCallMembers, useHasOngoingScreenShare } = useCallStateHooks();
  const callingState = useCallCallingState();
  const participantCount = useParticipantCount();
  const custom = useCallCustomData();
  const members = useCallMembers();
  const screenShare = useHasOngoingScreenShare();
  const [layout, setLayout] = useState(custom?.isGroup ? 'grid' : 'speaker');
  const [showPeople, setShowPeople] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const elapsed = useElapsed(callingState === CallingState.JOINED);
  const audioOnly = Boolean(custom?.audioOnly);
  const others = members.filter((m) => m.user_id !== call.currentUserId).map((m) => m.user);
  const title = custom?.isGroup ? custom.title || 'Group call' : others[0]?.name || 'Call';
  const status = STATUS[callingState] || formatDuration(elapsed);
  const leave = () => call.leave().catch(() => {});

  if (minimized) {
    return (
      <div className="fixed right-4 bottom-20 z-[55] flex items-center gap-3 rounded-full bg-neutral py-2 pr-2 pl-4 text-neutral-content shadow-2xl md:bottom-6 animate-pop">
        <div className="text-sm">
          <p className="font-semibold leading-tight">{title}</p>
          <p className="text-xs opacity-70">{status} · {participantCount} in call</p>
        </div>
        <button className="btn btn-circle btn-sm btn-ghost" onClick={() => setMinimized(false)} aria-label="Expand call"><Maximize2 className="size-4" /></button>
        <button className="btn btn-circle btn-sm btn-error" onClick={leave} aria-label="End call"><PhoneOff className="size-4" /></button>
      </div>
    );
  }

  // Screen shares always look best in speaker layout
  const Layout = layout === 'grid' && !screenShare ? PaginatedGridLayout : SpeakerLayout;

  return (
    <div className="fixed inset-0 z-[55] flex bg-neutral-950 text-white animate-fade-in" role="dialog" aria-label={`Call: ${title}`}>
      <StreamTheme className="chatx-call flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">{title}</p>
            <p className={`text-sm ${STATUS[callingState] ? 'text-warning' : 'opacity-70'}`}>
              {audioOnly ? 'Audio' : 'Video'} · {status} · {participantCount} {participantCount === 1 ? 'person' : 'people'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button className="btn btn-ghost btn-sm btn-circle text-white" onClick={() => setLayout((l) => (l === 'grid' ? 'speaker' : 'grid'))} aria-label="Switch layout" title="Switch layout">
              {layout === 'grid' ? <PanelTop className="size-5" /> : <LayoutGrid className="size-5" />}
            </button>
            <button className={`btn btn-ghost btn-sm btn-circle text-white ${showPeople ? 'btn-active' : ''}`} onClick={() => setShowPeople((s) => !s)} aria-label="Participants" title="Participants">
              <Users className="size-5" />
            </button>
            <button className="btn btn-ghost btn-sm btn-circle text-white" onClick={() => setMinimized(true)} aria-label="Minimize call" title="Minimize">
              <Minimize2 className="size-5" />
            </button>
          </div>
        </header>
        <div className="relative min-h-0 flex-1 px-2">
          {participantCount <= 1 && callingState === CallingState.JOINED && (
            <p className="absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1 text-sm">Waiting for others to join…</p>
          )}
          <Layout participantsBarPosition="bottom" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <ToggleAudioPublishingButton />
          {!audioOnly && <ToggleVideoPublishingButton />}
          <ScreenShareButton />
          <button onClick={leave} className="btn btn-circle btn-error btn-lg" aria-label="End call" title="End call"><PhoneOff /></button>
        </div>
      </StreamTheme>
      {showPeople && (
        <aside className="absolute inset-y-0 right-0 z-10 w-full max-w-sm overflow-y-auto bg-neutral-900 sm:static">
          <StreamTheme>
            <CallParticipantsList onClose={() => setShowPeople(false)} />
          </StreamTheme>
        </aside>
      )}
    </div>
  );
}
