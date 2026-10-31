import type { CSSProperties } from 'react';

/** Steps of the spacing scale in assets/spacing.css: `$4` is `--space-4`, 1rem, and the half steps `$0_5` and `$1_5` are 0.125rem and 0.375rem. */
export const spaceTokens = [
  '$0',
  '$0_5',
  '$1',
  '$1_5',
  '$2',
  '$3',
  '$4',
  '$5',
  '$6',
  '$8',
  '$10',
  '$12',
  '$16',
] as const;

export type Space = (typeof spaceTokens)[number];

/** Margins also take `auto`, e.g. to push an item to the end of a flex row. */
export type MarginSpace = Space | 'auto';

/**
 * Padding and margin props. `p` sets every side, `p-x` left and right, `p-y`
 * top and bottom, and `p-l`, `p-r`, `p-t`, `p-b` one side each; the `m` props
 * do the same for margin. A more specific prop wins over a broader one, so
 * `p="$4" p-t="$0"` pads every side but the top.
 */
export interface SpacingProps extends PaddingProps, MarginProps {}

/** The padding half of SpacingProps. */
export interface PaddingProps {
  /** Padding on every side. */
  p?: Space;
  /** Padding left and right. */
  'p-x'?: Space;
  /** Padding top and bottom. */
  'p-y'?: Space;
  /** Left padding. */
  'p-l'?: Space;
  /** Right padding. */
  'p-r'?: Space;
  /** Top padding. */
  'p-t'?: Space;
  /** Bottom padding. */
  'p-b'?: Space;
}

/** The margin half of SpacingProps, for components with fixed padding, such as Button. */
export interface MarginProps {
  /** Margin on every side. */
  m?: MarginSpace;
  /** Margin left and right. */
  'm-x'?: MarginSpace;
  /** Margin top and bottom. */
  'm-y'?: MarginSpace;
  /** Left margin. */
  'm-l'?: MarginSpace;
  /** Right margin. */
  'm-r'?: MarginSpace;
  /** Top margin. */
  'm-t'?: MarginSpace;
  /** Bottom margin. */
  'm-b'?: MarginSpace;
}

export const spacingPropNames = [
  'p',
  'p-x',
  'p-y',
  'p-l',
  'p-r',
  'p-t',
  'p-b',
  'm',
  'm-x',
  'm-y',
  'm-l',
  'm-r',
  'm-t',
  'm-b',
] as const satisfies readonly (keyof SpacingProps)[];

/**
 * Splits spacing props from the rest: the spacing becomes inline styles, and
 * everything else is left for the element, so `p` never lands in the DOM.
 */
export function splitSpacingProps<P extends SpacingProps>(
  props: P,
): [CSSProperties, Omit<P, keyof SpacingProps>] {
  const names: ReadonlySet<string> = new Set(spacingPropNames);
  const rest = Object.fromEntries(Object.entries(props).filter(([name]) => !names.has(name)));
  return [spacingStyle(props), rest as Omit<P, keyof SpacingProps>];
}

/** The CSS value for a step: `$4` reads `var(--space-4)`. */
export function spaceValue(space: MarginSpace): string {
  return space === 'auto' ? space : `var(--space-${space.slice(1)})`;
}

/** Resolves one side: its own prop, then its axis, then the all-sides prop. */
function side(
  props: SpacingProps,
  kind: 'p' | 'm',
  edge: 'l' | 'r' | 't' | 'b',
): string | undefined {
  const axis = edge === 'l' || edge === 'r' ? 'x' : 'y';
  const space = props[`${kind}-${edge}`] ?? props[`${kind}-${axis}`] ?? props[kind];
  return space === undefined ? undefined : spaceValue(space);
}

/** Inline styles for the spacing props. React leaves out the sides that are unset. */
export function spacingStyle(props: SpacingProps): CSSProperties {
  return {
    paddingTop: side(props, 'p', 't'),
    paddingRight: side(props, 'p', 'r'),
    paddingBottom: side(props, 'p', 'b'),
    paddingLeft: side(props, 'p', 'l'),
    marginTop: side(props, 'm', 't'),
    marginRight: side(props, 'm', 'r'),
    marginBottom: side(props, 'm', 'b'),
    marginLeft: side(props, 'm', 'l'),
  };
}
