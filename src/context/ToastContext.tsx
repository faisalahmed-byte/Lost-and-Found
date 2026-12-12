import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle, Info, WarningCircle, X } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (options: { title: string; description?: string; variant?: ToastVariant }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      description,
      variant = 'info',
    }: {
      title: string;
      description?: string;
      variant?: ToastVariant;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none md:bottom-5"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 shadow-soft animate-fade-up',
              item.variant === 'success' && 'border-[#BBE7CA]',
              item.variant === 'error' && 'border-[#F8CFC0]',
              item.variant === 'warning' && 'border-[#F6DBA2]',
              item.variant === 'info' && 'border-[#B8DDD9]'
            )}
          >
            <div className="mt-0.5 shrink-0">
              {item.variant === 'success' && (
                <CheckCircle className="h-5 w-5 text-[#15803D]" weight="fill" />
              )}
              {item.variant === 'error' && (
                <WarningCircle className="h-5 w-5 text-[#B93815]" weight="fill" />
              )}
              {item.variant === 'warning' && (
                <WarningCircle className="h-5 w-5 text-[#B45309]" weight="fill" />
              )}
              {item.variant === 'info' && (
                <Info className="h-5 w-5 text-[#0D5C57]" weight="fill" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#181816]">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs text-[#57534E] leading-relaxed">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Close notification"
              className="text-[#8C887F] hover:text-[#181816] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" weight="bold" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
