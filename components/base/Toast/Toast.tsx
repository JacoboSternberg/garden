import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Text } from '@/components/base/Text';
import './Toast.css';

export interface ToastProps {
  /** The message. One short sentence in sentence case, without exclamation marks. */
  children: ReactNode;
  /** An icon before the message, e.g. `<Icon name="check" />`. Hidden from screen readers. */
  icon?: ReactNode;
  /** One action at the end, e.g. an Undo: a compact `link` Button. Using it dismisses the toast. */
  action?: ReactNode;
  /** Milliseconds before the toast goes away, read when it appears. The timer bar follows it. */
  duration?: number;
  /** Set to false to send the toast away before its time. */
  open?: boolean;
  /** Called once the toast has left, whether its time ran out or it was sent away. */
  onDismiss?: () => void;
}

/**
 * A short, quiet note that confirms something the person just did, and goes
 * away on its own. It has no live region of its own: show it in a `ToastStack`,
 * which announces it.
 *
 * One countdown drives both the bar and the dismissal, so they can't drift
 * apart. It freezes while the pointer is over the toast, or anything in it has
 * focus; in a `ToastStack` that goes for the whole stack, so a toast leaving
 * can't shift the one being aimed at.
 */
export function Toast({
  children,
  icon,
  action,
  duration = 5000,
  open = true,
  onDismiss,
}: ToastProps) {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const remaining = useRef(duration);
  const [finished, setFinished] = useState(false);
  const [gone, setGone] = useState(false);
  const leaving = finished || !open;
  const notifyDismissed = useEffectEvent(() => {
    onDismiss?.();
  });

  useEffect(() => {
    const element = root.current;
    if (leaving || element === null) return;
    const group = element.closest('[data-toast-group]') ?? element;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Focus is checked each frame, because removing a focused element doesn't
    // reliably fire blur. Hover is tracked from events, starting from :hover for
    // a toast that arrives under the pointer.
    let hovered = group.matches(':hover');
    const handleEnter = () => {
      hovered = true;
    };
    const handleLeave = () => {
      hovered = false;
    };
    group.addEventListener('pointerenter', handleEnter);
    group.addEventListener('pointerleave', handleLeave);

    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      if (!hovered && !group.matches(':focus-within')) {
        remaining.current = Math.max(0, remaining.current - Math.max(0, now - last));
      }
      last = now;
      // Under reduced motion the bar steps down once a second.
      const shown = reduced ? Math.ceil(remaining.current / 1000) * 1000 : remaining.current;
      if (bar.current !== null) {
        bar.current.style.transform = `scaleX(${String(Math.min(1, shown / duration))})`;
      }
      if (remaining.current <= 0) {
        setFinished(true);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      group.removeEventListener('pointerenter', handleEnter);
      group.removeEventListener('pointerleave', handleLeave);
    };
  }, [leaving, duration]);

  // Waits for the exit that the leaving class started. Under reduced motion
  // there is none, so the toast goes at once.
  useEffect(() => {
    const element = root.current;
    if (!leaving || element === null) return;
    let active = true;
    void Promise.allSettled(element.getAnimations().map((animation) => animation.finished)).then(
      () => {
        if (!active) return;
        setGone(true);
        notifyDismissed();
      },
    );
    return () => {
      active = false;
    };
  }, [leaving]);

  // The click reaches here after the action's own handler has run.
  function handleActionClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest('button, a') !== null) {
      setFinished(true);
    }
  }

  if (gone) return null;

  return (
    <div ref={root} className={leaving ? 'toast toast--leaving' : 'toast'}>
      {icon !== undefined && (
        <span className="toast__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <Text variant="body-sm" as="div" className="toast__message">
        {children}
      </Text>
      {action !== undefined && (
        // biome-ignore lint/a11y/noStaticElementInteractions: only hears clicks bubbling from the action, which handles the keyboard.
        // biome-ignore lint/a11y/useKeyWithClickEvents: only hears clicks bubbling from the action, which handles the keyboard.
        <div className="toast__action" onClick={handleActionClick}>
          {action}
        </div>
      )}
      <div ref={bar} className="toast__bar" aria-hidden="true" />
    </div>
  );
}
