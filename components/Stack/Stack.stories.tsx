import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Box, spaceTokens } from '@/components/Box';
import { Text } from '@/components/Text';
import { Stack, stackDirections } from './Stack';

const sites = ['social.site', 'news.site', 'video.site'];

const item = {
  background: 'var(--bg-sunken)',
  border: '1px dashed var(--border-control)',
  padding: 'var(--space-2) var(--space-3)',
};

const meta = {
  component: Stack,
  args: {
    gap: '$3',
    children: sites.map((site) => (
      <Text key={site} variant="body" style={item}>
        {site}
      </Text>
    )),
  },
  argTypes: {
    gap: { control: 'select', options: [undefined, ...spaceTokens] },
    direction: { control: 'inline-radio', options: stackDirections },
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
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A vertical stack by default, with `gap` between its children. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const [first, second] = sites.map((site) => canvas.getByText(site));
    const stack = first?.parentElement;
    await expect(stack).toHaveStyle({ display: 'flex', flexDirection: 'column', rowGap: '12px' });
    if (!first || !second) throw new Error('Stack story: sites are missing');
    // $3 is 0.75rem between items, top to bottom.
    const gap = second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
    await expect(gap).toBeCloseTo(12);
  },
};

/** `direction="horizontal"` runs the children in a row. */
export const Horizontal: Story = {
  args: { direction: 'horizontal', gap: '$2' },
  play: async ({ canvas }) => {
    const [first, second] = sites.map((site) => canvas.getByText(site));
    if (!first || !second) throw new Error('Stack story: sites are missing');
    await expect(first.parentElement).toHaveStyle({ flexDirection: 'row', columnGap: '8px' });
    await expect(second.getBoundingClientRect().left).toBeGreaterThan(
      first.getBoundingClientRect().right,
    );
  },
};

/** Stacks take Box's spacing props and `as`: here a list of sites, padded and nested in a page column. */
export const Nested: Story = {
  args: { children: undefined },
  render: () => (
    <Stack gap="$6" p="$4" style={{ background: 'var(--bg-surface)' }}>
      <Text variant="title-3" as="h1">
        Set aside
      </Text>
      <Stack as="ul" gap="$2" p="$0" m="$0" style={{ listStyle: 'none' }} aria-label="Sites">
        {sites.map((site) => (
          <Box as="li" key={site} style={item}>
            <Text variant="body">{site}</Text>
          </Box>
        ))}
      </Stack>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list', { name: 'Sites' });
    await expect(list.tagName).toBe('UL');
    await expect(list).toHaveStyle({ rowGap: '8px', padding: '0px', margin: '0px' });
    await expect(list.parentElement).toHaveStyle({ padding: '16px', rowGap: '24px' });
  },
};

/** Long hostnames wrap within a narrow stack. */
export const LongContent: Story = {
  args: {
    style: { maxWidth: '16rem' },
    children: ['averyveryverylongsubdomainofaratherwordywebsite.example.com', 'social.site'].map(
      (site) => (
        <Text key={site} variant="body" style={item}>
          {site}
        </Text>
      ),
    ),
  },
  play: async ({ canvas }) => {
    const long = canvas.getByText(/averyvery/);
    await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth);
  },
};

/** A stack with nothing in it renders an empty flex container. */
export const Empty: Story = {
  args: { children: undefined },
};

/** On the dark tokens, so the test checks contrast at night too. */
export const Dark: Story = {
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};
