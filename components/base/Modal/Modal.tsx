import { useId, useLayoutEffect, useRef } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode, SyntheticEvent } from 'react';
import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';
import './Modal.css';

export interface ModalProps {
  /** Shows the modal. The holder keeps this, and sets it to false in `onClose`. */
  open: boolean;
  /** Names the modal, at the top of it, e.g. "Set a schedule". */
  title: string;
  /** A line below the title, which describes the modal for screen readers too. */
  description?: string;
  /** Called when the modal should close: Escape, or a click on the scrim. */
  onClose: () => void;
  /** Sits at the bottom right, e.g. a quiet Cancel and a primary Save. */
  actions?: ReactNode;
  /** The modal's content. Taller than the window leaves, it scrolls. */
  children?: ReactNode;
}

/** A popover open inside the modal, which Escape and a click outside should close first. */
function hasOpenPopover(dialog: HTMLElement) {
  return dialog.querySelector(':popover-open') !== null;
}

/**
 * A dialog over the page, with a scrim behind it. It is a native `dialog` shown
 * with `showModal()`, so the browser puts it in the top layer, keeps focus inside
 * it and makes the page behind inert, moves focus to its first control on open,
 * and returns focus to whatever had it on close.
 *
 * The holder decides when it closes, in `onClose`, and owns the buttons in
 * `actions`; the Modal knows nothing about what they do.
 */
export function Modal({ open, title, description, onClose, actions, children }: ModalProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedScrim = useRef(false);

  // The cleanup also runs if the holder unmounts it while open, so focus still
  // goes back.
  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
    };
  }, [open]);

  // The browser can close it without asking, e.g. a second Escape in a row on
  // Chrome, whatever handleKeyDown does. A close the holder asked for finds
  // `open` already false; one from a remount finds the dialog open again.
  function handleClose(event: SyntheticEvent<HTMLDialogElement>) {
    if (open && !event.currentTarget.open) onClose();
  }

  // Asks the holder rather than letting the browser close it, unless an open
  // popover or a control inside has already taken the key.
  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (hasOpenPopover(event.currentTarget)) return;
    event.preventDefault();
    onClose();
  }

  // Only a press that began on the scrim counts, so dragging a text selection
  // out of a field doesn't close the modal. A press while a popover is open
  // only closes the popover.
  function handlePointerDown(event: PointerEvent<HTMLDialogElement>) {
    pressedScrim.current =
      event.target === event.currentTarget && !hasOpenPopover(event.currentTarget);
  }

  function handleClick(event: SyntheticEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget && pressedScrim.current) onClose();
    pressedScrim.current = false;
  }

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby={titleId}
      aria-describedby={description === undefined ? undefined : descriptionId}
      onClose={handleClose}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      <Stack gap="$4" className="modal__surface">
        <Stack gap="$1">
          <Text variant="title-3" as="h2" id={titleId}>
            {title}
          </Text>
          {description !== undefined && (
            <Text variant="body-sm" id={descriptionId} className="modal__description">
              {description}
            </Text>
          )}
        </Stack>
        {children !== undefined && <div className="modal__body">{children}</div>}
        {actions !== undefined && (
          <Stack direction="horizontal" justify="flex-end" gap="$2">
            {actions}
          </Stack>
        )}
      </Stack>
    </dialog>
  );
}
