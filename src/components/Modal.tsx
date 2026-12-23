import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative w-full max-w-[95vw] ${maxWidthClass} rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[88dvh] flex flex-col`}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-gradient-to-r from-[#0f2a52] to-[#153668] text-white shrink-0">
          <h2 className="text-base sm:text-lg font-bold tracking-tight truncate pr-2">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title} dialog`}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/15 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto tds-scroll">{children}</div>
      </div>
    </div>
  );
}
