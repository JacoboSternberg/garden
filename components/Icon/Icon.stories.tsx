import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Text } from '@/components/Text';
import { Icon, iconNames, isIconName } from './Icon';

/**
 * The stories take `name` as free text, so you can type any name to try it.
 * Only bundled names draw an icon; the All story lists them.
 */
type IconStoryArgs = { name: string };

function IconPreview({ name }: IconStoryArgs) {
  if (!isIconName(name)) {
    return <Text variant="body-sm">“{name}” isn’t bundled.</Text>;
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
      <Icon name={name} />
      <Icon name={name} style={{ width: '1.25rem', height: '1.25rem' }} />
      <Icon name={name} style={{ width: '3rem', height: '3rem' }} />
    </div>
  );
}

const meta = {
  args: { name: 'clock' },
  argTypes: {
    name: { control: 'text', description: 'A Tabler icon name, e.g. clock or info-circle.' },
  },
  parameters: { layout: 'centered' },
  render: (args) => <IconPreview {...args} />,
  decorators: [
    (Story) => (
      <div
        style={{
          padding: 'var(--space-6)',
          background: 'var(--bg-canvas)',
          color: 'var(--text-primary)',
        }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<IconStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Type a name in the `name` control: shown at 18px, 20px and 48px. */
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const icons = canvasElement.querySelectorAll('svg.icon');
    await expect(icons).toHaveLength(3);
    await expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
    await expect(icons[0]).toHaveAttribute('stroke-width', '1.6');
  },
};

/** The small marks draw a little bolder. */
export const Bold: Story = {
  args: { name: 'x' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg.icon')).toHaveAttribute('stroke-width', '1.8');
  },
};

/** A name Garden doesn't bundle draws nothing and says so. */
export const NotBundled: Story = {
  args: { name: 'non-existent-icon-000' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toBeNull();
    await expect(canvasElement).toHaveTextContent('“non-existent-icon-000” isn’t bundled');
  },
};

/** Every bundled icon with its name. */
export const All: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 7rem)',
        gap: 'var(--space-4)',
      }}
    >
      {iconNames.map((name) => (
        <div
          key={name}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'var(--space-2)',
          }}
        >
          <Icon name={name} style={{ width: '1.5rem', height: '1.5rem' }} />
          <Text variant="code">{name}</Text>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('svg.icon')).toHaveLength(iconNames.length);
  },
};

/** Pinned to dark mode: the icons take the text color. */
export const Dark: Story = { ...All, globals: { theme: 'dark' } };
