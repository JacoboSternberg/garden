import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import { spaceTokens } from '@/components/Box';
import spacingCss from './spacing.css?raw';

// A reference sheet for spacing.css. Values and notes are read from the
// stylesheet, so it stays the only place steps are defined.

const declaration = /^\s*--space-([0-9_]+):\s*(.+?);\s*\/\*\s*(.*?)\s*\*\//gm;
const steps = [...spacingCss.matchAll(declaration)].map(([, step = '', value = '', px = '']) => ({
  step,
  value,
  px,
}));

function SpacingSheet() {
  return (
    <Stack
      gap="$6"
      p="$8"
      style={{ minHeight: '100vh', boxSizing: 'border-box', background: 'var(--bg-canvas)' }}
    >
      <Text variant="body" style={{ maxWidth: '44rem', color: 'var(--text-secondary)' }}>
        Padding, margin and gaps come from one scale in rem, so space grows with the browser’s font
        size. Components take a step as <code>$4</code>; stylesheets read <code>--space-4</code>.
      </Text>
      <Stack as="ul" gap="$3" p="$0" m="$0" style={{ listStyle: 'none' }} aria-label="Steps">
        {steps.map(({ step, value, px }) => (
          <Stack as="li" key={step} direction="horizontal" gap="$4" align="center">
            <Text variant="code" style={{ width: '4rem' }}>
              ${step}
            </Text>
            <Text variant="numeric" style={{ width: '9rem', color: 'var(--text-secondary)' }}>
              {value} · {px}
            </Text>
            <span
              data-step={step}
              style={{
                width: `var(--space-${step})`,
                height: 'var(--space-4)',
                background: 'var(--accent-vivid)',
                borderRadius: '2px',
              }}
            />
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}

const meta = {
  title: 'Foundations/Spacing',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scale: Story = {
  render: () => <SpacingSheet />,
  play: async ({ canvasElement, step }) => {
    await step('spacing.css and spaceTokens hold the same steps', async () => {
      await expect(steps.map(({ step: name }) => `$${name}`)).toEqual([...spaceTokens]);
    });
    await step('Each step is its number of quarter rems', async () => {
      for (const { step: name } of steps) {
        const bar = canvasElement.querySelector(`[data-step="${name}"]`);
        // `0_5` is half a quarter rem, `1_5` one and a half.
        const quarters = Number(name.replace('_', '.'));
        await expect(bar?.getBoundingClientRect().width).toBeCloseTo(quarters * 4);
      }
    });
  },
};
