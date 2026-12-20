import { useEffect, useRef } from 'react';

/** Binds a MediaStream to a <video>/<audio> element. */
export default function MediaView({ stream, kind = 'video', muted = false, mirror = false, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream || null;
    ref.current?.play?.().catch(() => {});
  }, [stream]);
  if (kind === 'audio') return <audio ref={ref} autoPlay playsInline />;
  return <video ref={ref} autoPlay playsInline muted={muted} className={`${mirror ? '-scale-x-100' : ''} ${className}`} />;
}
