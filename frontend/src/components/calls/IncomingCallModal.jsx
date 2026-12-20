import { Phone, PhoneOff, Video } from 'lucide-react';
import { useCall } from '../../context/CallContext';
import Avatar from '../common/Avatar';

export default function IncomingCallModal() {
  const { call, acceptCall, rejectCall } = useCall();
  if (call.status !== 'incoming') return null;
  const video = call.callType === 'video';

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center" role="alertdialog" aria-label={`Incoming ${call.callType} call`}>
      <div className="animate-pop w-full max-w-sm rounded-3xl bg-base-100 p-8 text-center shadow-2xl">
        <p className="flex items-center justify-center gap-2 text-sm font-medium opacity-70">
          {video ? <Video className="size-4" /> : <Phone className="size-4" />} Incoming {call.callType} call
        </p>
        <div className="mx-auto my-6 w-fit rounded-full ring-pulse"><Avatar user={call.peer} size="xl" /></div>
        <h2 className="text-2xl font-bold">{call.peer?.name}</h2>
        <p className="mt-1 text-sm opacity-60">is calling you…</p>
        <div className="mt-8 flex justify-center gap-10">
          <div className="flex flex-col items-center gap-2">
            <button onClick={rejectCall} className="btn btn-circle btn-lg btn-error" aria-label="Reject call"><PhoneOff /></button>
            <span className="text-xs opacity-70">Decline</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button onClick={acceptCall} className="btn btn-circle btn-lg btn-success animate-bounce" aria-label="Accept call">{video ? <Video /> : <Phone />}</button>
            <span className="text-xs opacity-70">Accept</span>
          </div>
        </div>
      </div>
    </div>
  );
}
