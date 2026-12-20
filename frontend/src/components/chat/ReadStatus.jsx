import { Check, CheckCheck, Clock, AlertCircle } from 'lucide-react';

export default function ReadStatus({ message, className = 'size-4' }) {
  if (message.failed) return <AlertCircle className={`${className} text-error`} aria-label="Failed" />;
  if (message.pending) return <Clock className={`${className} opacity-60`} aria-label="Sending" />;
  if (message.isRead) return <CheckCheck className={`${className} text-info`} aria-label="Read" />;
  if (message.isDelivered) return <CheckCheck className={`${className} opacity-60`} aria-label="Delivered" />;
  return <Check className={`${className} opacity-60`} aria-label="Sent" />;
}
