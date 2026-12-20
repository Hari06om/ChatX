import { useEffect } from 'react';
import { startRingtone } from '../../utils/sound';

export default function useRingtone(outgoing) {
  useEffect(() => startRingtone(outgoing), [outgoing]);
}
