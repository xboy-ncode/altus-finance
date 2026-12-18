'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
  };
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const VARIANT_STYLES: Record<ToastVariant, { icon: typeof CheckCircle2; iconClass: string; borderClass: string }> = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-emerald-500',
    borderClass: 'border-emerald-500/30',
  },
  error: {
    icon: AlertCircle,
    iconClass: 'text-rose-500',
    borderClass: 'border-rose-500/30',
  },
  info: {
    icon: Info,
    iconClass: 'text-blue-500',
    borderClass: 'border-blue-500/30',
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (variant: ToastVariant, message: string) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setItems((prev) => [...prev.slice(-4), { id, message, variant }]);
      setTimeout(() => {
        dismiss(id);
      }, 4000);
    },
    [dismiss]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast: {
        success: (msg: string) => push('success', msg),
        error: (msg: string) => push('error', msg),
        info: (msg: string) => push('info', msg),
      },
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {items.map((item) => {
          const cfg = VARIANT_STYLES[item.variant];
          const Icon = cfg.icon;
          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-2.5 bg-card text-card-foreground border ${cfg.borderClass} shadow-lg rounded-xl p-3.5 text-sm animate-in fade-in slide-in-from-bottom-2 duration-200`}
            >
              <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${cfg.iconClass}`} />
              <span className="flex-1 leading-snug">{item.message}</span>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                aria-label="Cerrar notificación"
              >
                <X className="h-4 w-4" />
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
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

