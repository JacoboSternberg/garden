import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Text, textVariants } from './Text';
import type { TextVariant } from './Text';

const meta = {
  component: Text,
  args: { variant: 'body', children: 'social.site is blocked on weekdays' },
  argTypes: {
    variant: {
      control: 'select',
      options: textVariants,
      table: { type: { summary: textVariants.map((variant) => `'${variant}'`).join(' | ') } },
    },
    as: { control: 'select', options: [undefined, 'h1', 'h2', 'h3', 'p', 'span', 'label'] },
  },
  // Pages set text on the canvas ground; tokens follow the browser's light or dark mode.
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, { viewMode }) => (
      <div
        style={{
          // Fill the canvas in story view; on the docs page each preview sizes to fit.
          minHeight: viewMode === 'docs' ? undefined : '100vh',
          boxSizing: 'border-box',
          padding: '1.5rem',
          background: 'var(--bg-canvas)',
          color: 'var(--text-primary)',
        }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One variant, with controls for trying the others. */
export const Default: Story = {};

/** Sample copy from the design's type scale board. */
const samples: Record<TextVariant, string> = {
  display: 'Your garden is resting',
  'title-1': 'Edit your garden',
  'title-2': 'Schedules',
  'title-3': 'Three sites are set aside',
  'body-lg': 'Come back when you are ready. It will all be here.',
  body: 'social.site is blocked on weekdays',
  'body-sm': 'news.site opens again at 6:00 pm',
  label: 'Set aside a site',
  caption: 'Last paused 2 hours ago',
  overline: 'Today · 3 sites',
  code: '*.social.site/feed',
  numeric: '06:00 pm · 1:45:00 left',
};

/** Each variant's default element, which TypeScale checks. */
const expectedTags: Record<TextVariant, string> = {
  display: 'H1',
  'title-1': 'H1',
  'title-2': 'H2',
  'title-3': 'H3',
  'body-lg': 'P',
  body: 'P',
  'body-sm': 'P',
  label: 'SPAN',
  caption: 'SPAN',
  overline: 'SPAN',
  code: 'CODE',
  numeric: 'SPAN',
};

/** Every variant, in the design's order, labelled with its name. */
export const TypeScale: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {textVariants.map((variant) => (
        <div key={variant} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <Text variant="caption">{variant}</Text>
          <Text variant={variant} data-variant={variant}>
            {samples[variant]}
          </Text>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const variant of textVariants) {
      const element = canvasElement.querySelector(`[data-variant="${variant}"]`);
      await expect(element?.tagName).toBe(expectedTags[variant]);
      await expect(element).toHaveClass('text', `text--${variant}`);
      await expect(element).toHaveTextContent(samples[variant]);
    }
  },
};

/**
 * The type scale on the dark tokens, whatever the browser's mode, so the
 * story test checks contrast in dark mode too. Left off the docs page: the
 * theme applies to the whole page, which follows the Theme toolbar.
 */
export const TypeScaleDark: Story = {
  ...TypeScale,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
  play: async (context) => {
    await TypeScale.play?.(context);
    // --text-primary is ceramic-50 (#e9ece4) at night.
    const body = context.canvasElement.querySelector('[data-variant="body"]');
    await expect(body).toHaveStyle({ color: 'rgb(233, 236, 228)' });
  },
};

/** Long titles, hostnames and copy wrap within a narrow column instead of overflowing it. */
export const LongContent: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '16rem' }}>
      <Text variant="title-3" data-testid="title">
        averyveryverylongsubdomainofaratherwordywebsite.example.com is resting
      </Text>
      <Text variant="body" data-testid="body">
        Come back when you are ready. The rest of the garden is still open to you, and it will
        all be here, exactly as you left it.
      </Text>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const element of [canvas.getByTestId('title'), canvas.getByTestId('body')]) {
      await expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);
    }
  },
};

/** `as` changes the element, not the style: here a field's label is a real `<label>`. */
export const AsLabel: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <Text variant="label" as="label" htmlFor="site">
        Set aside a site
      </Text>
      <input id="site" type="text" placeholder="example.com" />
    </div>
  ),
  play: async ({ canvas }) => {
    const label = canvas.getByText('Set aside a site');
    await expect(label.tagName).toBe('LABEL');
    await expect(label).toHaveClass('text--label');
    await expect(canvas.getByLabelText('Set aside a site')).toBeInstanceOf(HTMLInputElement);
  },
};

/** Site names in body copy are set in `<strong>`, at the scale's 500 weight. */
export const WithStrong: Story = {
  args: {
    children: (
      <>
        <strong>social.site</strong> is blocked on weekdays
      </>
    ),
  },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText('social.site')).fontWeight).toBe('500');
  },
};

/** Text with nothing to say renders an empty element rather than failing. */
export const Empty: Story = {
  args: { children: undefined },
};
