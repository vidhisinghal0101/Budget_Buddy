import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 3200);
  }, [removeToast]);

  const badgeStyles = {
    success: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400',
    error: 'border-red-500/40 bg-red-500/15 text-red-400',
    info: 'border-primary/40 bg-primary/15 text-primary'
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Non-blocking Toast Stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto glass-card px-4 py-3.5 flex items-center justify-between gap-3 shadow-2xl border border-main/80 animate-in fade-in slide-in-from-bottom-2 duration-200"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 text-xs font-bold ${badgeStyles[toast.type] || badgeStyles.success}`}>
                {toast.type === 'error' ? '!' : toast.type === 'info' ? 'i' : '✓'}
              </span>
              <p className="text-sm font-semibold text-main truncate">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-muted hover:text-main text-sm font-bold px-1 transition-colors"
              aria-label="Close notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { showToast: () => {} };
  }
  return ctx;
}
