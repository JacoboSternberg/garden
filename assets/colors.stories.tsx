import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { expect } from 'storybook/test';
import { Text } from '@/components/Text';
import colorsCss from './colors.css?raw';

// A reference sheet for the values in colors.css. Hex labels are read from the
// stylesheet at render time, so colors.css stays the only source of values.

interface Family {
  name: string;
  description: string;
  /** Each step is a `--<name>-<step>` variable; an empty step is plain `--<name>`. */
  steps: readonly string[];
}

function variableName(family: Family, step: string): string {
  return step ? `--${family.name}-${step}` : `--${family.name}`;
}

const steps = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'] as const;

// Every family on one sheet, light-mode scales first, then the dark-mode additions.
const families: Family[] = [
  {
    name: 'lichen',
    description: 'Neutral stone, from #9EA390 down to Forest night',
    steps: ['0', ...steps],
  },
  { name: 'sage', description: 'Muted green fills, from Sage mist', steps },
  { name: 'leaf', description: 'Primary green, from New leaf to Olive', steps },
  { name: 'bark', description: 'Supporting warm brown, from Zen rock #6A4416', steps },
  { name: 'slate', description: 'Supporting blue, from Zen rock #566C98', steps },
  { name: 'white', description: 'Surfaces, and labels on the light accent', steps: [''] },
  {
    name: 'ceramic',
    description: 'Dark-mode neutral with a faint green undertone',
    steps: [...steps, '950'],
  },
  { name: 'lantern', description: 'Dark-mode warm glow', steps },
  {
    name: 'glaze',
    description: 'Tinted darks for calm fills and banners, like color pooling in a raku bowl',
    steps: ['moss', 'moss-dim', 'slate', 'amber'],
  },
];

const missing = 'missing';

/** Every variable colors.css declares, read from its source. */
const declaredVariables = [...colorsCss.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].flatMap(
  ([, variable]) => variable ?? [],
);

const listedVariables = families.flatMap((family) =>
  family.steps.map((step) => variableName(family, step)),
);

function readColor(variable: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || missing;
}

const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem',
    minHeight: '100vh',
    boxSizing: 'border-box',
    padding: '2rem',
    background: 'var(--bg-canvas)',
    color: 'var(--text-primary)',
  },
  // Eleven columns, the longest scale, so steps line up across families.
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(11, minmax(0, 1fr))',
    gap: '0.5rem',
    margin: '0.75rem 0 0',
    padding: 0,
    listStyle: 'none',
  },
  swatch: {
    height: '4.5rem',
    borderRadius: '0.5rem',
    // Outlines the swatches closest to the ground, light or dark.
    boxShadow: 'inset 0 0 0 1px color-mix(in srgb, currentColor 12%, transparent)',
  },
  label: { display: 'flex', flexDirection: 'column', marginTop: '0.375rem' },
} satisfies Record<string, CSSProperties>;

// The sheet sits on the canvas ground and text tokens, so the Theme toolbar
// (or the browser's mode) shows every color against light or dark.
function Palette() {
  return (
    <div style={styles.page}>
      {families.map((family) => (
        <section key={family.name}>
          <Text variant="title-3" as="h2">
            {family.name}{' '}
            <Text variant="code">
              {family.steps.some(Boolean) ? `--${family.name}-*` : `--${family.name}`}
            </Text>
          </Text>
          <Text variant="body-sm">{family.description}</Text>
          <ul style={styles.grid}>
            {family.steps.map((step) => {
              const variable = variableName(family, step);
              return (
                <li key={step}>
                  <div style={{ ...styles.swatch, background: `var(${variable})` }} />
                  <span style={styles.label}>
                    <Text variant="code" as="span">
                      {step || family.name}
                    </Text>
                    <Text variant="code" as="span">
                      {readColor(variable)}
                    </Text>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

const meta = {
  title: 'Foundations/Colors',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Keeps this sheet and colors.css in sync both ways: every step shown here must
 * be defined in the stylesheet, and every color the stylesheet declares must be
 * shown on it.
 */
const matchesStylesheet: Story['play'] = async ({ canvas, step }) => {
  await step('Every swatch has a color in colors.css', async () => {
    await expect(canvas.queryAllByText(missing)).toHaveLength(0);
  });
  await step('Every color in colors.css has a swatch', async () => {
    await expect(declaredVariables.length).toBeGreaterThan(0);
    await expect(declaredVariables.filter((v) => !listedVariables.includes(v))).toEqual([]);
  });
};

/** Every color in colors.css, for auditing the palette in either theme. */
export const All: Story = {
  render: () => <Palette />,
  play: matchesStylesheet,
};

/**
 * The same sheet on the dark tokens, whatever the browser's mode, so the story
 * test checks its labels' contrast in dark mode too. Left off the docs page:
 * the theme applies to the whole page, which follows the Theme toolbar.
 */
export const AllDark: Story = {
  ...All,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};
