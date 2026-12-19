import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Bell, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  order: Bell,
};

const TONES = {
  success: 'border-emerald-200 bg-[#FFFDF9] text-[#1C1917]',
  error: 'border-rose-200 bg-[#FFFDF9] text-[#1C1917]',
  info: 'border-[#E6DFD3] bg-[#FFFDF9] text-[#1C1917]',
  order: 'border-[#C84B18]/40 bg-[#FFFDF9] text-[#1C1917]',
};

const ICON_COLORS = {
  success: 'text-emerald-700 bg-emerald-50',
  error: 'text-rose-700 bg-rose-50',
  info: 'text-[#57534E] bg-[#F3EDE3]',
  order: 'text-[#C84B18] bg-[#FCECE4]',
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, type = 'info', duration = 4500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 top-16 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm sm:items-stretch">
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => {
            const Icon = ICONS[toast.type] || Info;
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.16 }}
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${
                  TONES[toast.type] || TONES.info
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    ICON_COLORS[toast.type] || ICON_COLORS.info
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  {toast.title && (
                    <p className="text-sm font-semibold text-[#1C1917]">{toast.title}</p>
                  )}
                  {toast.message && (
                    <p className="mt-0.5 text-xs leading-relaxed text-[#57534E]">
                      {toast.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="rounded-md p-1 text-[#78716C] transition-colors hover:bg-[#F3EDE3] hover:text-[#1C1917]"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
