/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Toast notification component — temporary success/error/info messages
 * that auto-dismiss after a configurable duration.
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastProps {
  type: ToastType;
  message: string;
  duration?: number;
  onClose?: () => void;
  className?: string;
}

const TYPE_CONFIG: Record<ToastType, { icon: React.ReactNode; bg: string; border: string; text: string }> = {
  success: {
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
    bg: 'bg-emerald-950/60',
    border: 'border-emerald-500/40',
    text: 'text-emerald-300',
  },
  error: {
    icon: <AlertCircle className="w-4 h-4 shrink-0" />,
    bg: 'bg-rose-950/60',
    border: 'border-rose-500/40',
    text: 'text-rose-300',
  },
  info: {
    icon: <Info className="w-4 h-4 shrink-0" />,
    bg: 'bg-blue-950/60',
    border: 'border-blue-500/40',
    text: 'text-blue-300',
  },
  warning: {
    icon: <AlertCircle className="w-4 h-4 shrink-0" />,
    bg: 'bg-amber-950/60',
    border: 'border-amber-500/40',
    text: 'text-amber-300',
  },
};

function ToastComponent({ type, message, duration = 4000, onClose, className = '' }: ToastProps) {
  const [visible, setVisible] = React.useState(true);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const config = TYPE_CONFIG[type];

  React.useEffect(() => {
    timerRef.current = setTimeout(() => {
      setVisible(false);
      setTimeout(() => {
        onClose?.();
      }, 200);
    }, duration);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [duration, onClose]);

  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 px-4 py-3 rounded-2xl border ${config.bg} ${config.border} ${config.text} shadow-2xl ${className}`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex-shrink-0">{config.icon}</div>
      <span className="text-sm font-medium">{message}</span>
      <button
        type="button"
        onClick={() => {
          setVisible(false);
          onClose?.();
        }}
        className="ml-2 p-1 text-neutral-400 hover:text-white hover:bg-neutral-800/50 rounded"
        aria-label="Dismiss"
      >
        <span className="sr-only">Dismiss</span>
        <span className="text-[10px]">×</span>
      </button>
    </div>
  );
}

let toastContainer: HTMLElement | null = null;
let root: ReturnType<typeof createRoot> | null = null;

function ensureContainer(): HTMLElement {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'fixed top-4 right-4 z-[70] flex flex-col gap-2 pointer-events-none';
    document.body.appendChild(toastContainer);
    root = createRoot(toastContainer);
  }
  return toastContainer;
}

export function showToast(
  type: ToastType,
  message: string,
  duration?: number,
  onClose?: () => void
): void {
  const container = ensureContainer();
  const el = document.createElement('div');
  container.appendChild(el);

  root!.render(React.createElement(ToastComponent, { type, message, duration, onClose }));
}
