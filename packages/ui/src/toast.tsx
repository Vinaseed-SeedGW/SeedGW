'use client';

import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { createContext, use, useMemo, useState, type ReactNode } from 'react';
import { cn } from './cn';

const TOAST_DURATION_MS = 4000;

type ToastTone = 'success' | 'warning' | 'error';
type ToastItem = { id: number; tone: ToastTone; message: string };

type ToastContextValue = {
  state: { toasts: ToastItem[] };
  actions: {
    show: (toast: Omit<ToastItem, 'id'>) => void;
    dismiss: (id: number) => void;
  };
  meta: { durationMs: number };
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const value = use(ToastContext);
  if (!value) throw new Error('Component nay phai nam trong ToastProvider.');
  return value;
}

const TONE_CLASS: Record<ToastTone, string> = {
  success:
    'bg-gradient-to-r from-brand to-tech-emerald text-primary-foreground border border-tech-mint/30',
  warning: 'bg-warning-soft text-text border border-warning/60',
  error: 'bg-danger text-primary-foreground border border-danger',
};

const TONE_ICON: Record<ToastTone, typeof CheckCircle2> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

let nextToastId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const actions = useMemo<ToastContextValue['actions']>(() => {
    const dismiss = (id: number) => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    };
    return {
      dismiss,
      show: (toast) => {
        const id = nextToastId++;
        setToasts((current) => [...current, { ...toast, id }]);
        setTimeout(() => dismiss(id), TOAST_DURATION_MS);
      },
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ state: { toasts }, actions, meta: { durationMs: TOAST_DURATION_MS } }),
    [toasts, actions],
  );

  return (
    <ToastContext value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="fixed right-4 bottom-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col gap-2.5"
      >
        {toasts.map((toast) => {
          const Icon = TONE_ICON[toast.tone];
          return (
            <div
              key={toast.id}
              className={cn(
                'tech-toast-in flex items-center gap-2.5 rounded-xl px-4 py-3 font-bold shadow-lg',
                TONE_CLASS[toast.tone],
              )}
            >
              <Icon size={18} className="flex-none" aria-hidden />
              <span className="min-w-0 flex-1">{toast.message}</span>
              <button
                type="button"
                aria-label="Đóng thông báo"
                onClick={() => actions.dismiss(toast.id)}
                className="flex-none rounded-full p-1 opacity-80 transition-opacity hover:opacity-100"
              >
                <X size={15} aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext>
  );
}
