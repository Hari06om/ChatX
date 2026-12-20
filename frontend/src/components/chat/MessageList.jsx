import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, X } from 'lucide-react';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import { formatDayDivider } from '../../utils/format';

export default function MessageList({ messages, userId, hasMore, loadingMore, onLoadMore, isTyping, onRetry, onDiscard }) {
  const ref = useRef(null);
  const prevHeight = useRef(0);
  const prevCount = useRef(0);
  const prevFirst = useRef(null);
  const [atBottom, setAtBottom] = useState(true);
  const [lightbox, setLightbox] = useState(null);

  const scrollToBottom = (smooth) => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });

  // keep position when older messages are prepended; stick to bottom for new ones
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const first = messages[0]?._id;
    if (prevFirst.current && first !== prevFirst.current && prevCount.current) {
      el.scrollTop = el.scrollHeight - prevHeight.current + el.scrollTop;
    } else if (!prevCount.current) {
      scrollToBottom(false);
    } else if (messages.length > prevCount.current) {
      const last = messages[messages.length - 1];
      if (atBottom || last?.sender?._id === userId) scrollToBottom(true);
    }
    prevFirst.current = first;
    prevCount.current = messages.length;
    prevHeight.current = el.scrollHeight;
  }, [messages]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isTyping && atBottom) scrollToBottom(true);
  }, [isTyping]); // eslint-disable-line react-hooks/exhaustive-deps

  const onScroll = () => {
    const el = ref.current;
    prevHeight.current = el.scrollHeight;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 120);
    if (el.scrollTop < 80 && hasMore && !loadingMore) onLoadMore();
  };

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={ref} onScroll={onScroll} className="chat-wallpaper scroll-thin h-full overflow-y-auto px-3 py-4 sm:px-6" role="log" aria-live="polite">
        {loadingMore && <div className="flex justify-center py-2"><span className="loading loading-spinner loading-sm text-primary" /></div>}
        {!hasMore && messages.length > 0 && (
          <p className="mx-auto mb-2 w-fit rounded-full bg-base-100/80 px-3 py-1 text-xs opacity-60">Beginning of your conversation</p>
        )}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          const grouped = !newDay && prev?.sender?._id === m.sender?._id && new Date(m.createdAt) - new Date(prev.createdAt) < 5 * 60e3;
          return (
            <Fragment key={m._id}>
              {newDay && (
                <div className="sticky top-0 z-10 my-3 flex justify-center">
                  <span className="rounded-full bg-base-100 px-3 py-1 text-xs font-medium shadow-sm">{formatDayDivider(m.createdAt)}</span>
                </div>
              )}
              <MessageBubble message={m} mine={m.sender?._id === userId} grouped={grouped} onImageClick={setLightbox} onRetry={onRetry} onDiscard={onDiscard} />
            </Fragment>
          );
        })}
        {isTyping && <TypingIndicator />}
      </div>
      {!atBottom && (
        <button onClick={() => scrollToBottom(true)} className="btn btn-circle btn-sm absolute right-4 bottom-4 shadow-lg" aria-label="Scroll to latest">
          <ArrowDown className="size-4" />
        </button>
      )}
      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 animate-fade-in" onClick={() => setLightbox(null)} role="dialog" aria-label="Image preview">
          <button className="btn btn-circle btn-ghost absolute top-4 right-4 text-white" aria-label="Close"><X /></button>
          <img src={lightbox} alt="" className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
