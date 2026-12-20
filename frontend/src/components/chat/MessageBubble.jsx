import { FileText, Download, RotateCcw, Trash2 } from 'lucide-react';
import ReadStatus from './ReadStatus';
import { assetUrl, formatBytes, formatTime } from '../../utils/format';

export default function MessageBubble({ message, mine, grouped, onImageClick, onRetry, onDiscard }) {
  const { messageType, attachment, content } = message;
  const url = assetUrl(attachment?.url);

  return (
    <div className={`flex animate-fade-in ${mine ? 'justify-end' : 'justify-start'} ${grouped ? 'mt-0.5' : 'mt-3'}`}>
      <div
        className={`relative max-w-[85%] rounded-2xl px-3 py-2 shadow-sm sm:max-w-[70%] ${
          mine ? 'bg-primary text-primary-content' : 'bg-base-100'
        } ${!grouped ? (mine ? 'rounded-tr-md' : 'rounded-tl-md') : ''} ${messageType === 'image' ? 'p-1.5' : ''}`}
      >
        {messageType === 'image' && (
          <button onClick={() => onImageClick(url)} className="block overflow-hidden rounded-xl" aria-label="Open image">
            <img src={url} alt={attachment?.name || 'image'} loading="lazy" className="max-h-80 w-full min-w-40 object-cover" />
          </button>
        )}
        {messageType === 'file' && (
          <a href={url} target="_blank" rel="noreferrer" download={attachment?.name}
            className={`flex items-center gap-3 rounded-xl p-2 ${mine ? 'bg-primary-content/15' : 'bg-base-200'}`}>
            <div className={`grid size-10 place-items-center rounded-lg ${mine ? 'bg-primary-content/20' : 'bg-primary/15 text-primary'}`}><FileText className="size-5" /></div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{attachment?.name}</p>
              <p className="text-xs opacity-70">{formatBytes(attachment?.size)}</p>
            </div>
            <Download className="size-4 opacity-70" />
          </a>
        )}
        {content && <p className={`text-[15px] leading-snug break-words whitespace-pre-wrap ${messageType !== 'text' ? 'px-1.5 pt-1.5' : ''}`}>{content}</p>}
        <div className={`flex items-center justify-end gap-1 text-[11px] ${mine ? 'text-primary-content/75' : 'opacity-50'} ${messageType === 'image' && !content ? 'absolute right-3 bottom-2.5 rounded-full bg-black/45 px-1.5 text-white' : 'mt-0.5'}`}>
          <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
          {mine && <ReadStatus message={message} className={`size-3.5 ${message.isRead ? '!text-sky-200' : ''}`} />}
        </div>
        {message.failed && (
          <div className="mt-1 flex items-center justify-end gap-2 text-xs">
            <span>Not sent</span>
            <button className="btn btn-xs" onClick={() => onRetry(message)}><RotateCcw className="size-3" /> Retry</button>
            <button className="btn btn-xs btn-ghost" onClick={() => onDiscard(message)} aria-label="Discard"><Trash2 className="size-3" /></button>
          </div>
        )}
      </div>
    </div>
  );
}
