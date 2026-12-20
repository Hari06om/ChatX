import { useState } from 'react';
import { Phone, PhoneOff, Video } from 'lucide-react';
import { useCall as useStreamCall, useCallStateHooks } from '@stream-io/video-react-sdk';
import Avatar from '../common/Avatar';
import { callApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { mediaErrorMessage } from '../../context/CallContext';
import useRingtone from './useRingtone';

export default function IncomingCall() {
  const call = useStreamCall();
  const { useCallCreatedBy, useCallCustomData, useCallMembers } = useCallStateHooks();
  const caller = useCallCreatedBy();
  const custom = useCallCustomData();
  const members = useCallMembers();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  useRingtone(false);
  const audioOnly = Boolean(custom?.audioOnly);

  const accept = async () => {
    setBusy(true);
    try {
      if (audioOnly) await call.camera.disable();
      await call.join();
    } catch (e) {
      toast.error(mediaErrorMessage(e, audioOnly));
      setBusy(false);
    }
  };

  const reject = async () => {
    setBusy(true);
    await callApi.update(call.id, 'reject').catch(() => {});
    await call.leave({ reject: true, reason: 'decline' }).catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center" role="alertdialog" aria-label="Incoming call">
      <div className="animate-pop w-full max-w-sm rounded-3xl bg-base-100 p-8 text-center shadow-2xl">
        <p className="flex items-center justify-center gap-2 text-sm font-medium opacity-70">
          {audioOnly ? <Phone className="size-4" /> : <Video className="size-4" />}
          Incoming {custom?.isGroup ? 'group ' : ''}{audioOnly ? 'audio' : 'video'} call
        </p>
        <div className="mx-auto my-6 w-fit rounded-full ring-pulse"><Avatar user={caller} size="xl" /></div>
        <h2 className="text-2xl font-bold">{caller?.name}</h2>
        <p className="mt-1 text-sm opacity-60">
          {custom?.isGroup ? `${custom.title || 'Group'} · ${members.length} people` : 'is calling you…'}
        </p>
        <div className="mt-8 flex justify-center gap-10">
          <div className="flex flex-col items-center gap-2">
            <button onClick={reject} disabled={busy} className="btn btn-circle btn-lg btn-error" aria-label="Reject call"><PhoneOff /></button>
            <span className="text-xs opacity-70">Decline</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button onClick={accept} disabled={busy} className="btn btn-circle btn-lg btn-success" aria-label="Accept call">
              {busy ? <span className="loading loading-spinner" /> : audioOnly ? <Phone /> : <Video />}
            </button>
            <span className="text-xs opacity-70">Accept</span>
          </div>
        </div>
      </div>
    </div>
  );
}
