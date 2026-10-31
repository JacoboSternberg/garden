import { useLayoutEffect, useRef } from 'react';
import { Toast } from '@/components/base/Toast';
import type { ToastEntry } from './useToasts';
import './ToastStack.css';

export interface ToastStackProps {
  /** The toasts to show, oldest first: `toasts` from `useToasts`. */
  toasts: readonly ToastEntry[];
  /** Called with a toast's `key` once it has left: `remove` from `useToasts`. */
  onDismiss: (key: string) => void;
}

/**
 * Holds a page's toasts over its content, pinned to the edge of the nearest
 * positioned ancestor. Keep it mounted while empty: it is the live region that
 * announces each new toast, and a region that appears with its content isn't
 * read out. It takes no pointer events itself, so an empty stack blocks nothing.
 *
 * The toasts already showing glide to their new places. This and the toasts'
 * own enter and exit are plain CSS and Web Animations rather than a
 * `<ViewTransition>`: a toast timing out shouldn't start a transition of the
 * whole page, which would swallow clicks on it while it ran.
 */
export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  const stack = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, HTMLDivElement>());
  const tops = useRef(new Map<string, number>());

  // Offsets ignore transforms, so a glide already running doesn't skew them, and
  // a composite of `add` lets a new glide build on it instead of jumping.
  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stackTop = stack.current?.offsetTop ?? 0;
    const next = new Map<string, number>();
    for (const [key, item] of items.current) {
      const top = stackTop + item.offsetTop;
      next.set(key, top);
      const previous = tops.current.get(key);
      if (!reduced && previous !== undefined && previous !== top) {
        item.animate(
          [
            { transform: `translateY(${String(previous - top)}px)` },
            { transform: 'translateY(0)' },
          ],
          { duration: 160, easing: 'ease-out', composite: 'add' },
        );
      }
    }
    tops.current = next;
  }, [toasts]);

  return (
    <div
      ref={stack}
      role="status"
      aria-atomic="false"
      aria-relevant="additions"
      className="toast-stack"
      data-toast-group
    >
      {toasts.map((toast) => (
        <div
          key={toast.key}
          ref={(item) => {
            if (item !== null) items.current.set(toast.key, item);
            return () => {
              items.current.delete(toast.key);
            };
          }}
          className="toast-stack__item"
        >
          <Toast
            icon={toast.icon}
            action={toast.action}
            duration={toast.duration}
            open={toast.open}
            onDismiss={() => {
              onDismiss(toast.key);
            }}
          >
            {toast.message}
          </Toast>
        </div>
      ))}
    </div>
  );
}
