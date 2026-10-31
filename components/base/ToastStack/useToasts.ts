import { useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';

/** The most toasts showing at once. Any more send the oldest away. */
export const maxToasts = 3;

export interface ToastOptions {
  /** What the toast is about. Showing the same `id` again replaces the toast and restarts its timer. */
  id?: string;
  /** The message. */
  message: ReactNode;
  /** An icon before the message, e.g. `<Icon name="check" />`. */
  icon?: ReactNode;
  /** One action at the end, e.g. an Undo: a compact `link` Button. */
  action?: ReactNode;
  /** Milliseconds before the toast goes away. Defaults to Toast's own. */
  duration?: number;
}

export interface ToastEntry extends ToastOptions {
  /** Unique to this showing, so a replacement starts afresh. */
  key: string;
  /** False once the toast has been sent away, while it plays its exit. */
  open: boolean;
}

function addToast(toasts: readonly ToastEntry[], toast: ToastEntry): ToastEntry[] {
  const replaced = toasts.map((other) =>
    toast.id !== undefined && other.id === toast.id ? { ...other, open: false } : other,
  );
  // The new one takes a place too, so this many of the oldest have to go.
  const excess = replaced.filter((other) => other.open).length + 1 - maxToasts;
  const evicted = new Set(
    replaced
      .filter((other) => other.open)
      .slice(0, Math.max(0, excess))
      .map((other) => other.key),
  );
  return [
    ...replaced.map((other) => (evicted.has(other.key) ? { ...other, open: false } : other)),
    toast,
  ];
}

/**
 * The toasts to give a `ToastStack`, oldest first. A page shows one with
 * `show`, and passes `toasts` and `remove` to its stack.
 */
export function useToasts() {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const nextKey = useRef(0);

  const show = useCallback((options: ToastOptions) => {
    const key = String(nextKey.current++);
    setToasts((current) => addToast(current, { ...options, key, open: true }));
  }, []);

  /** Sends away the toast with this `id` before its time, through its normal exit. */
  const dismiss = useCallback((id: string) => {
    setToasts((current) =>
      current.map((toast) => (toast.id === id ? { ...toast, open: false } : toast)),
    );
  }, []);

  /** Forgets a toast once it has left: the stack's `onDismiss`. */
  const remove = useCallback((key: string) => {
    setToasts((current) => current.filter((toast) => toast.key !== key));
  }, []);

  return { toasts, show, dismiss, remove };
}
