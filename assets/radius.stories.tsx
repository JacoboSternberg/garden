import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';
import radiusCss from './radius.css?raw';

// A reference sheet for radius.css. Values and notes are read from the
// stylesheet; the list below is what it should hold, so adding, removing or
// changing a step means changing both.
const expected = [
  { step: 'xs', px: '6px' },
  { step: 'sm', px: '8px' },
  { step: 'md', px: '10px' },
  { step: 'lg', px: '12px' },
  { step: 'xl', px: '14px' },
  { step: 'full', px: '9999px' },
];

const declaration = /^\s*--radius-([a-z]+):\s*(.+?);\s*\/\*\s*(.*?)\s*\*\//gm;
const steps = [...radiusCss.matchAll(declaration)].map(([, step = '', value = '', note = '']) => {
  // The comment is "6px: what uses it"; full has no px value, only its uses.
  const [, px = '', uses = note] = /^(\d+px): (.*)$/.exec(note) ?? [];
  return { step, value, px, uses };
});

// Every component stylesheet and source, to check none sets a radius of its own.
const sources = import.meta.glob<string>('../components/**/*.{css,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const literalRadius = /(?:border(?:-[a-z]+)*-radius|borderRadius):(?!\s*['"]?var\(--radius-)/;

function RadiusSheet() {
  return (
    <Stack gap="$6">
      <Text variant="body" style={{ maxWidth: '44rem', color: 'var(--text-secondary)' }}>
        Corners come from one scale in rem, so they grow with the browser’s font size. Larger things
        get rounder corners; <code>--radius-full</code> makes pills and circles.
      </Text>
      <Stack as="ul" gap="$4" p="$0" m="$0" style={{ listStyle: 'none' }} aria-label="Steps">
        {steps.map(({ step, value, px, uses }) => (
          <Stack as="li" key={step} direction="horizontal" gap="$4" align="center">
            <span
              data-step={step}
              style={{
                flex: 'none',
                width: 'var(--space-12)',
                height: 'var(--space-12)',
                borderRadius: `var(--radius-${step})`,
                background: 'var(--bg-calm)',
                boxShadow: 'inset 0 0 0 1px var(--border-control)',
              }}
            />
            <Text variant="code" style={{ width: '9rem' }}>
              --radius-{step}
            </Text>
            <Text variant="numeric" style={{ width: '9rem', color: 'var(--text-secondary)' }}>
              {px ? `${value} · ${px}` : value}
            </Text>
            <Text variant="body-sm" style={{ color: 'var(--text-secondary)' }}>
              {uses}
            </Text>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}

const meta = {
  title: 'Foundations/Radius',
  parameters: { canvas: { padding: 'var(--space-8)' } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scale: Story = {
  render: () => <RadiusSheet />,
  play: async ({ canvasElement, step }) => {
    await step('radius.css holds the steps listed in this story', async () => {
      await expect(steps.map(({ step: name }) => name)).toEqual(expected.map((e) => e.step));
    });
    await step('Each step renders its px value', async () => {
      for (const { step: name, px } of expected) {
        const sample = canvasElement.querySelector(`[data-step="${name}"]`);
        await expect(sample && getComputedStyle(sample).borderTopLeftRadius).toBe(px);
      }
    });
    await step('Components read radii only from the scale', async () => {
      const literal = Object.entries(sources).flatMap(([path, source]) =>
        source
          .split('\n')
          .filter((line) => literalRadius.test(line))
          .map((line) => `${path}: ${line.trim()}`),
      );
      await expect(literal).toEqual([]);
    });
  },
};
