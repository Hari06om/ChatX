import { SERVER_URL } from '../services/api';

export const assetUrl = (url) => (url?.startsWith('/uploads/') ? `${SERVER_URL}${url}` : url || '');

const sameDay = (a, b) => a.toDateString() === b.toDateString();

/** Accepts Date, ISO string, ms or Stream's nanosecond timestamps. */
export function toDate(value) {
  if (value == null || value === '') return null;
  if (value instanceof Date) return value;
  if (typeof value === 'number' || /^\d+$/.test(value)) {
    const n = Number(value);
    return new Date(n > 1e14 ? n / 1e6 : n);
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatTime(date) {
  const d = toDate(date);
  if (!d) return '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatListTime(date) {
  const d = toDate(date);
  if (!d) return '';
  const now = new Date();
  if (sameDay(d, now)) return formatTime(d);
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return 'Yesterday';
  if (now - d < 6 * 864e5) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : '2-digit' });
}

export function formatDayDivider(date) {
  const d = new Date(date);
  const now = new Date();
  if (sameDay(d, now)) return 'Today';
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatLastSeen(value) {
  const date = toDate(value);
  if (!date) return 'offline';
  const diff = (Date.now() - date) / 1000;
  if (diff < 60) return 'last seen just now';
  if (diff < 3600) return `last seen ${Math.floor(diff / 60)} min ago`;
  return `last seen ${formatListTime(date).toLowerCase()}${sameDay(date, new Date()) ? '' : ` at ${formatTime(date)}`}`;
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

export function messagePreview(m) {
  if (!m) return 'No messages yet';
  if (m.deleted_at || m.type === 'deleted') return 'Message deleted';
  if (m.text) return m.text;
  const a = m.attachments?.[0];
  if (!a) return '';
  if (a.type === 'image') return '📷 Photo';
  if (a.type === 'video') return '🎬 Video';
  if (a.type === 'voiceRecording' || a.type === 'audio') return '🎤 Audio';
  return `📎 ${a.title || 'File'}`;
}
