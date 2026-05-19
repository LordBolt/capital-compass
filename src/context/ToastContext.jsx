import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const ToastContext = createContext(null);

function parseToastArgs(message, arg2, arg3) {
  if (typeof arg2 === 'object' && arg2 !== null && !Array.isArray(arg2)) {
    return { message, type: 'success', duration: 3200, action: null, ...arg2 };
  }
  const type = typeof arg2 === 'string' ? arg2 : 'success';
  const duration = typeof arg3 === 'number' ? arg3 : undefined;
  return { message, type, duration, action: null };
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message, arg2, arg3) => {
      const { message: msg, type, duration, action } = parseToastArgs(message, arg2, arg3);
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message: msg, type, action }]);
      const ms = duration ?? (action ? 8000 : type === 'error' ? 4500 : 3200);
      const timer = setTimeout(() => dismiss(id), ms);
      timersRef.current.set(id, timer);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        className="fixed left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2 w-[min(100%,22rem)] px-4 pointer-events-none top-[max(3.75rem,env(safe-area-inset-top,0px))]"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const isError = t.type === 'error';
          return (
            <div
              key={t.id}
              role={isError ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3.5 animate-fade-up text-textMain ${
                isError ? 'border-2 border-danger' : 'border border-glassBorder'
              }`}
              style={{
                backgroundColor: 'var(--color-card)',
                boxShadow: isError
                  ? '0 12px 40px rgba(0, 0, 0, 0.35)'
                  : '0 8px 28px rgba(0, 0, 0, 0.2)',
                ...(isError ? { borderColor: 'var(--color-danger)' } : {}),
              }}
            >
              {isError ? (
                <AlertCircle size={20} className="text-danger shrink-0 mt-0.5" strokeWidth={2.25} />
              ) : (
                <CheckCircle2 size={20} className="text-success shrink-0 mt-0.5" strokeWidth={2.25} />
              )}
              <p className="text-sm font-semibold flex-1 leading-snug">{t.message}</p>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    dismiss(t.id);
                    t.action.onClick();
                  }}
                  className="shrink-0 text-sm font-bold text-accent px-2 py-0.5"
                >
                  {t.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="text-textMuted hover:text-textMain shrink-0 p-0.5"
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
