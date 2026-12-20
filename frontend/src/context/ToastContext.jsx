import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';

const ToastContext = createContext(null);
const ICONS = { success: CheckCircle2, info: Info, warning: AlertTriangle, error: XCircle };
const STYLES = { success: 'text-success', info: 'text-info', warning: 'text-warning', error: 'text-error' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const show = useCallback(
    (message, type = 'info', { title, duration = 4000, onClick } = {}) => {
      const id = ++idRef.current;
      setToasts((t) => [...t.slice(-3), { id, message, type, title, onClick }]);
      if (duration) setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss]
  );

  const toast = useRef(null);
  toast.current ||= {};
  Object.assign(toast.current, {
    show,
    success: (m, o) => show(m, 'success', o),
    error: (m, o) => show(m, 'error', o),
    info: (m, o) => show(m, 'info', o),
    warning: (m, o) => show(m, 'warning', o),
  });

  return (
    <ToastContext.Provider value={toast.current}>
      {children}
      <div className="toast toast-top toast-end z-[100] p-3" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div
              key={t.id}
              role="status"
              onClick={() => { t.onClick?.(); dismiss(t.id); }}
              className={`animate-pop flex w-80 max-w-[calc(100vw-1.5rem)] items-start gap-3 rounded-box border border-base-300 bg-base-100 p-3 shadow-xl ${t.onClick ? 'cursor-pointer' : ''}`}
            >
              <Icon className={`mt-0.5 size-5 shrink-0 ${STYLES[t.type]}`} />
              <div className="min-w-0 flex-1 text-sm">
                {t.title && <p className="font-semibold">{t.title}</p>}
                <p className="break-words whitespace-normal opacity-80">{t.message}</p>
              </div>
              <button className="btn btn-ghost btn-xs btn-circle" aria-label="Dismiss" onClick={(e) => { e.stopPropagation(); dismiss(t.id); }}>
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
