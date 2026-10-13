import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { expect } from 'storybook/test';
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
    padding: '2rem',
    fontFamily: 'var(--font-interface)',
  },
  heading: { margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 500 },
  variable: { fontFamily: 'var(--font-technical)', fontSize: '0.875rem', fontWeight: 400 },
  description: { margin: 0, fontSize: '0.875rem' },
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
  label: {
    display: 'flex',
    flexDirection: 'column',
    marginTop: '0.375rem',
    fontFamily: 'var(--font-technical)',
    fontSize: '0.75rem',
  },
} satisfies Record<string, CSSProperties>;

function Palette({ families }: { families: Family[] }) {
  return (
    <div style={styles.page}>
      {families.map((family) => (
        <section key={family.name}>
          <h2 style={styles.heading}>
            {family.name}{' '}
            <code style={styles.variable}>
              {family.steps.some(Boolean) ? `--${family.name}-*` : `--${family.name}`}
            </code>
          </h2>
          <p style={styles.description}>{family.description}</p>
          <ul style={styles.grid}>
            {family.steps.map((step) => {
              const variable = variableName(family, step);
              return (
                <li key={step}>
                  <div style={{ ...styles.swatch, background: `var(${variable})` }} />
                  <span style={styles.label}>
                    <span>{step || family.name}</span>
                    <span>{readColor(variable)}</span>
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

// TODO: Labels inherit Storybook's default text color, which is hard to read on
// the light ground. Once semantic tokens and text components land, set the
// ground and text from tokens here, as the Dark story does with raw scales.
export const Light: Story = {
  render: () => <Palette families={lightFamilies} />,
  play: matchesStylesheet,
};

/** The dark-mode additions, shown on the darkest ceramic ground they're made for. */
export const Dark: Story = {
  render: () => (
    <div style={{ background: 'var(--ceramic-900)', color: 'var(--ceramic-50)', minHeight: '100vh' }}>
      <Palette families={darkFamilies} />
    </div>
  ),
  play: matchesStylesheet,
};
