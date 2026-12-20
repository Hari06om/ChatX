import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ConfirmContext = createContext(null);

/** Promise-based confirmation dialog: `if (await confirm({ title, message })) ...` */
export function ConfirmProvider({ children }) {
  const [opts, setOpts] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback(
    (o) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setOpts({ confirmText: 'Confirm', cancelText: 'Cancel', danger: false, ...o });
      }),
    []
  );
  const close = (value) => {
    resolver.current?.(value);
    setOpts(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {opts && (
        <div className="modal modal-open modal-bottom sm:modal-middle" role="dialog" aria-modal="true" onKeyDown={(e) => e.key === 'Escape' && close(false)}>
          <div className="modal-box animate-pop">
            <h3 className="text-lg font-semibold">{opts.title}</h3>
            {opts.message && <p className="py-3 text-sm opacity-75">{opts.message}</p>}
            <div className="modal-action">
              <button className="btn btn-ghost" onClick={() => close(false)}>{opts.cancelText}</button>
              <button autoFocus className={`btn ${opts.danger ? 'btn-error' : 'btn-primary'}`} onClick={() => close(true)}>
                {opts.confirmText}
              </button>
            </div>
          </div>
          <div className="modal-backdrop bg-black/40" onClick={() => close(false)} />
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
