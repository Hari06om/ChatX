import { PhoneOff } from 'lucide-react';
import { useCall as useStreamCall, useCallStateHooks } from '@stream-io/video-react-sdk';
import Avatar from '../common/Avatar';
import useRingtone from './useRingtone';

export default function OutgoingCall() {
  const call = useStreamCall();
  const { useCallMembers, useCallCustomData, useLocalParticipant } = useCallStateHooks();
  const members = useCallMembers();
  const custom = useCallCustomData();
  const me = useLocalParticipant();
  useRingtone(true);
  const others = members.filter((m) => m.user_id !== call.currentUserId).map((m) => m.user);
  const title = custom?.isGroup ? custom.title || 'Group call' : others[0]?.name;

  return (
    <div className="fixed inset-0 z-[55] flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-primary/60 via-neutral-950 to-secondary/40 p-6 text-center text-white animate-fade-in" role="dialog" aria-label="Calling">
      <div className="flex -space-x-4">
        {(custom?.isGroup ? others.slice(0, 4) : others.slice(0, 1)).map((u) => (
          <div key={u.id} className="rounded-full ring-4 ring-neutral-950 ring-pulse"><Avatar user={u} size={custom?.isGroup ? 'lg' : 'xl'} /></div>
        ))}
      </div>
      <h2 className="text-3xl font-bold">{title}</h2>
      <p className="opacity-80">{custom?.audioOnly ? 'Audio' : 'Video'} calling{custom?.isGroup ? ` ${others.length} people` : ''}…</p>
      {!custom?.audioOnly && me?.videoStream && <p className="text-xs opacity-60">Your camera is ready</p>}
      <button onClick={() => call.leave({ reject: true, reason: 'cancel' }).catch(() => {})} className="btn btn-circle btn-lg btn-error mt-8" aria-label="Cancel call">
        <PhoneOff />
      </button>
    </div>
  );
}
