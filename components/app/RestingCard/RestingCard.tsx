import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Text } from '@/components/base/Text';
import './RestingCard.css';

type RestingCardProps = {
  /** What the card says, e.g. "Your garden is resting". */
  title: string;
  /** One line under the title, e.g. how many sites are set aside. */
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'title'>;

/**
 * The garden's state: a card with a title and one line, e.g. while it rests,
 * is awake, or has yet to be planted. Show at most one per screen, at the top
 * of the popup and the blocked screen. It is a state, not a message, so it
 * has no dismiss, no action and no live-region role: it goes away when the
 * garden wakes. The logo belongs to the screen's header, not the card.
 */
export function RestingCard({ title, children, className, ...props }: RestingCardProps) {
  const classes = ['resting-card', className].filter(Boolean).join(' ');

  return (
    <div {...props} className={classes}>
      <Text variant="title-3" as="p">
        {title}
      </Text>
      <Text variant="body-sm" as="div" className="resting-card__line">
        {children}
      </Text>
    </div>
  );
}
