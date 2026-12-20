import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Paperclip, Send, Smile, X, FileText } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import useTypingEmitter from '../../hooks/useTypingEmitter';
import { formatBytes } from '../../utils/format';

const EmojiPicker = lazy(() => import('emoji-picker-react'));
const MAX_FILE = 10 * 1024 * 1024;
const ACCEPT = 'image/*,.pdf,.txt,.zip,.doc,.docx,.xls,.xlsx,.pptx,.mp3,.mp4';

export default function MessageInput({ conversationId, onSendText, onSendFile }) {
  const { settings } = useSettings();
  const toast = useToast();
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [progress, setProgress] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const { onType, stop } = useTypingEmitter(conversationId);

  useEffect(() => {
    setText('');
    setFile(null);
    setShowEmoji(false);
    inputRef.current?.focus();
  }, [conversationId]);

  useEffect(() => {
    if (!file?.type.startsWith('image/')) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // auto-grow textarea
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const pickFile = (f) => {
    if (!f) return;
    if (f.size > MAX_FILE) return toast.error('Files must be 10 MB or smaller');
    setFile(f);
  };

  const submit = async (e) => {
    e?.preventDefault();
    const content = text.trim();
    if (!content && !file) return;
    stop();
    setShowEmoji(false);
    if (file) {
      setProgress(0);
      try {
        await onSendFile(file, content, setProgress);
        setFile(null);
        setText('');
      } catch (err) {
        toast.error(err.message);
      } finally {
        setProgress(null);
      }
    } else {
      setText('');
      onSendText(content);
    }
    inputRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && settings.enterToSend && !e.nativeEvent.isComposing) submit(e);
  };

  return (
    <div className="relative border-t border-base-300 bg-base-100 px-2 py-2 sm:px-4"
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pickFile(e.dataTransfer.files?.[0]); }}>
      {file && (
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-base-200 p-2 animate-fade-in">
          {preview ? <img src={preview} alt="" className="size-14 rounded-lg object-cover" /> : (
            <div className="grid size-14 place-items-center rounded-lg bg-primary/15 text-primary"><FileText /></div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs opacity-60">{formatBytes(file.size)}</p>
            {progress !== null && <progress className="progress progress-primary mt-1 w-full" value={progress} max="100" />}
          </div>
          <button className="btn btn-ghost btn-sm btn-circle" onClick={() => setFile(null)} disabled={progress !== null} aria-label="Remove attachment"><X className="size-4" /></button>
        </div>
      )}
      {showEmoji && (
        <div className="absolute bottom-full left-2 z-20 mb-2 shadow-2xl">
          <Suspense fallback={<div className="grid h-96 w-80 place-items-center rounded-box bg-base-100"><span className="loading loading-spinner" /></div>}>
            <EmojiPicker
              theme={settings.theme === 'chatx-dark' ? 'dark' : 'light'}
              onEmojiClick={(d) => { setText((t) => t + d.emoji); inputRef.current?.focus(); }}
              lazyLoadEmojis
              previewConfig={{ showPreview: false }}
              height={380}
              width={320}
            />
          </Suspense>
        </div>
      )}
      <form onSubmit={submit} className="flex items-end gap-1">
        <button type="button" className={`btn btn-ghost btn-circle ${showEmoji ? 'text-primary' : ''}`} onClick={() => setShowEmoji((s) => !s)} aria-label="Emoji">
          <Smile className="size-5" />
        </button>
        <button type="button" className="btn btn-ghost btn-circle" onClick={() => fileRef.current?.click()} aria-label="Attach file">
          <Paperclip className="size-5" />
        </button>
        <input ref={fileRef} type="file" hidden accept={ACCEPT} onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
        <textarea
          ref={inputRef}
          rows={1}
          value={text}
          maxLength={5000}
          onChange={(e) => { setText(e.target.value); if (e.target.value) onType(); else stop(); }}
          onKeyDown={onKeyDown}
          onPaste={(e) => { const f = e.clipboardData.files?.[0]; if (f) { e.preventDefault(); pickFile(f); } }}
          placeholder={file ? 'Add a caption…' : 'Type a message'}
          aria-label="Message"
          className="textarea min-h-10 flex-1 resize-none rounded-2xl border-0 bg-base-200 py-2.5 leading-snug focus:outline-none"
        />
        <button type="submit" className="btn btn-primary btn-circle" disabled={(!text.trim() && !file) || progress !== null} aria-label="Send">
          {progress !== null ? <span className="loading loading-spinner loading-sm" /> : <Send className="size-5" />}
        </button>
      </form>
    </div>
  );
}
