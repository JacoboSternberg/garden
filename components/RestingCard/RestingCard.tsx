import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Logo } from '@/components/Logo';
import { Text } from '@/components/Text';
import './RestingCard.css';

type RestingCardProps = {
  /** What the card says, e.g. "Your garden is resting". */
  title: string;
  /** One line under the title, e.g. how many sites are set aside. */
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'title'>;

/**
 * The garden's state while it rests: a card with the logo, a title and one
 * line. Show at most one per screen, at the top of the popup and the blocked
 * screen. It is a state, not a message, so it has no dismiss, no action and
 * no live-region role: it goes away when the garden wakes.
 */
export function RestingCard({ title, children, className, ...props }: RestingCardProps) {
  const classes = ['resting-card', className].filter(Boolean).join(' ');

  return (
    <div {...props} className={classes}>
      <Logo size={56} />
      <div className="resting-card__body">
        <Text variant="title-3" as="p">
          {title}
        </Text>
        <Text variant="body-sm" as="div" className="resting-card__line">
          {children}
        </Text>
      </div>
    </div>
  );
}
