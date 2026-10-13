import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Text } from '@/components/Text';
import { Box, boxDisplays } from './Box';
import { spaceTokens } from './spacing';

// Each Box shows its edges and padding on a sunken fill, so the spacing is visible.
const outlined = {
  background: 'var(--bg-sunken)',
  border: '1px dashed var(--border-control)',
  color: 'var(--text-primary)',
};

const spaceControl = { control: 'select', options: [undefined, ...spaceTokens] } as const;
const marginControl = { control: 'select', options: [undefined, ...spaceTokens, 'auto'] } as const;

const meta = {
  component: Box,
  args: { p: '$4', style: outlined, children: <Text variant="body">social.site</Text> },
  argTypes: {
    display: { control: 'select', options: boxDisplays },
    p: spaceControl,
    'p-x': spaceControl,
    'p-y': spaceControl,
    'p-l': spaceControl,
    'p-r': spaceControl,
    'p-t': spaceControl,
    'p-b': spaceControl,
    m: marginControl,
    'm-x': marginControl,
    'm-y': marginControl,
    'm-l': marginControl,
    'm-r': marginControl,
    'm-t': marginControl,
    'm-b': marginControl,
  },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, { viewMode }) => (
      <div
        style={{
          minHeight: viewMode === 'docs' ? undefined : '100vh',
          boxSizing: 'border-box',
          padding: 'var(--space-6)',
          background: 'var(--bg-canvas)',
          color: 'var(--text-primary)',
        }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Box>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Padding on every side, with controls for the rest of the props. */
export const Default: Story = {
  args: { 'data-testid': 'box' } as Story['args'],
  play: async ({ canvas }) => {
    const box = canvas.getByTestId('box');
    await expect(box.tagName).toBe('DIV');
    // $4 is 1rem.
    await expect(box).toHaveStyle({ display: 'flex', padding: '16px' });
  },
};

/** A side beats its axis, which beats every side: here `p`, then `p-y`, then `p-t`. */
export const PaddingPrecedence: Story = {
  args: { p: '$4', 'p-y': '$2', 'p-t': '$0', 'data-testid': 'box' } as Story['args'],
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('box')).toHaveStyle({
      paddingTop: '0px',
      paddingBottom: '8px',
      paddingLeft: '16px',
      paddingRight: '16px',
    });
  },
};

/** Margin props work like padding, and also take `auto`: here pushing a site's action to the end of a row. */
export const Margin: Story = {
  args: { p: undefined, style: undefined },
  render: () => (
    <Box p="$3" align="center" style={outlined}>
      <Text variant="body">social.site</Text>
      <Box m-l="auto" m-y="$1" p-x="$3" p-y="$1" style={outlined} data-testid="action">
        <Text variant="label">Remove</Text>
      </Box>
    </Box>
  ),
  play: async ({ canvas }) => {
    const action = canvas.getByTestId('action');
    await expect(action).toHaveStyle({ marginTop: '4px', marginBottom: '4px' });
    await expect(action.style.marginLeft).toBe('auto');
    // The row is wider than its contents, so `auto` takes up the difference.
    await expect(parseFloat(getComputedStyle(action).marginLeft)).toBeGreaterThan(0);
  },
};

/** `display`, `align` and `justify` lay out the children; `as` keeps the page's structure. */
export const Layout: Story = {
  args: {
    as: 'section',
    display: 'grid',
    justify: 'center',
    align: 'center',
    style: { ...outlined, minHeight: '8rem' },
    'aria-label': 'Resting',
    children: <Text variant="title-3">Your garden is resting</Text>,
  },
  play: async ({ canvas }) => {
    const section = canvas.getByRole('region', { name: 'Resting' });
    await expect(section.tagName).toBe('SECTION');
    await expect(section).toHaveStyle({
      display: 'grid',
      alignItems: 'center',
      justifyContent: 'center',
    });
  },
};

/** Spacing props never reach the element as attributes. */
export const NoStrayAttributes: Story = {
  args: { p: '$2', 'm-x': '$4', 'data-testid': 'box' } as Story['args'],
  play: async ({ canvas }) => {
    const box = canvas.getByTestId('box');
    await expect(box.hasAttribute('p')).toBe(false);
    await expect(box.hasAttribute('m-x')).toBe(false);
  },
};

/** Long hostnames wrap inside a narrow Box instead of overflowing it. */
export const LongContent: Story = {
  args: {
    display: 'block',
    style: { ...outlined, maxWidth: '16rem' },
    'data-testid': 'box',
    children: (
      <Text variant="body">
        averyveryverylongsubdomainofaratherwordywebsite.example.com is set aside
      </Text>
    ),
  } as Story['args'],
  play: async ({ canvas }) => {
    const box = canvas.getByTestId('box');
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};

/** An empty Box still renders its padding. */
export const Empty: Story = {
  args: { children: undefined, 'data-testid': 'box' } as Story['args'],
  play: async ({ canvas }) => {
    // 16px of padding each side, plus the 1px dashed border.
    await expect(canvas.getByTestId('box').offsetHeight).toBe(34);
  },
};

/** The same on the dark tokens, so the test checks contrast at night too. */
export const Dark: Story = {
  ...Margin,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};
