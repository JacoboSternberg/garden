import { Box, spaceValue } from '@/components/base/Box';
import type { BoxElement, BoxProps, Space } from '@/components/base/Box';

export const stackDirections = ['vertical', 'horizontal'] as const;

export type StackDirection = (typeof stackDirections)[number];

export type StackProps<E extends BoxElement = 'div'> = Omit<BoxProps<E>, 'display'> & {
  /** Space between the children, from Garden's scale. */
  gap?: Space;
  /** Defaults to `vertical`: children run top to bottom. */
  direction?: StackDirection;
};

/** A flex column or row of repeated items, evenly spaced. */
export function Stack<E extends BoxElement = 'div'>({
  gap,
  direction = 'vertical',
  style,
  ...props
}: StackProps<E>) {
  return (
    <Box
      {...(props as BoxProps<E>)}
      display="flex"
      style={{
        flexDirection: direction === 'vertical' ? 'column' : 'row',
        gap: gap === undefined ? undefined : spaceValue(gap),
        ...style,
      }}
    />
  );
}
