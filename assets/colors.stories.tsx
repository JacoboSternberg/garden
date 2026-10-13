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

const lightFamilies: Family[] = [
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
];

const darkFamilies: Family[] = [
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

const listedVariables = [...lightFamilies, ...darkFamilies].flatMap((family) =>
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

// Each sheet sets its own ground and ink from the scales it shows, so the
// light colors read on light and the dark ones on dark, whatever the
// browser's mode.
function Palette({ families, ground }: { families: Family[]; ground: CSSProperties }) {
  return (
    <div style={{ ...styles.page, ...ground }}>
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
 * shown in one of these stories.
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

export const Light: Story = {
  render: () => (
    <Palette
      families={lightFamilies}
      ground={{ background: 'var(--lichen-0)', color: 'var(--lichen-900)' }}
    />
  ),
  play: matchesStylesheet,
};

/** The dark-mode additions, shown on the darkest ceramic ground they're made for. */
export const Dark: Story = {
  render: () => (
    <Palette
      families={darkFamilies}
      ground={{ background: 'var(--ceramic-900)', color: 'var(--ceramic-50)' }}
    />
  ),
  play: matchesStylesheet,
};
