import { useCallback, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';

/** Emits typing:start once while typing and typing:stop after a pause. */
export default function useTypingEmitter(conversationId) {
  const { socket } = useSocket();
  const typing = useRef(false);
  const timer = useRef(null);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    if (typing.current) {
      typing.current = false;
      socket?.emit('typing:stop', { conversationId });
    }
  }, [socket, conversationId]);

  const onType = useCallback(() => {
    if (!typing.current) {
      typing.current = true;
      socket?.emit('typing:start', { conversationId });
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(stop, 2000);
  }, [socket, conversationId, stop]);

  useEffect(() => stop, [stop]);
  return { onType, stop };
}
