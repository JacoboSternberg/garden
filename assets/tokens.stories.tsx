import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { expect } from 'storybook/test';
import { Text } from '@/components/base/Text';
import colorsCss from './colors.css?raw';
import tokensCss from './tokens.css?raw';

// A review sheet for tokens.css: each token's light and dark value side by
// side, whatever mode the browser is in. Everything shown is parsed from the
// stylesheet's source, so tokens.css stays the only place tokens are defined.

interface Group {
  name: string;
  tokens: string[];
}

interface Block {
  groups: Group[];
  values: Map<string, { value: string; note: string }>;
}

const groupComment = /^\s*\/\*\s*(.+?)\s*\*\/\s*$/;
const declaration = /^\s*(--[a-z0-9-]+):\s*(.+?);\s*(?:\/\*\s*(.*?)\s*\*\/)?\s*$/;

/** Reads one block of tokens.css, in the format its header describes. */
function parseBlock(css: string): Block {
  const block: Block = { groups: [], values: new Map() };
  for (const line of css.split('\n')) {
    const group = groupComment.exec(line);
    if (group?.[1]) {
      block.groups.push({ name: group[1], tokens: [] });
      continue;
    }
    const [, token, value, note = ''] = declaration.exec(line) ?? [];
    if (token && value) {
      block.groups.at(-1)?.tokens.push(token);
      block.values.set(token, { value, note });
    }
  }
  return block;
}

const [lightCss = '', darkCss = ''] = tokensCss.split('@media (prefers-color-scheme: dark)');
const light = parseBlock(lightCss);
const dark = parseBlock(darkCss);

/** `var(--lichen-0)` reads as `lichen-0`, gradients keep their shape. */
function shortValue(value: string): string {
  return value.replace(/var\(--([a-z0-9-]+)\)/g, '$1');
}

const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem',
  },
  intro: { maxWidth: '44rem', color: 'var(--text-secondary)' },
  table: { width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse' },
  caption: { textAlign: 'start', paddingBottom: '0.5rem' },
  th: {
    padding: '0 0.75rem 0.5rem 0',
    borderBottom: '1px solid var(--border-default)',
    textAlign: 'start',
  },
  td: {
    padding: '0.625rem 0.75rem 0.625rem 0',
    borderBottom: '1px solid var(--border-subtle)',
    verticalAlign: 'top',
    overflowWrap: 'anywhere',
  },
  note: { color: 'var(--text-secondary)' },
  value: { display: 'block', marginTop: '0.375rem' },
  // Each chip is backed by its mode's surface, so the translucent night halo
  // reads as it will in use, and the outline takes that mode's ink.
  lightGround: {
    display: 'block',
    borderRadius: 'var(--radius-xs)',
    background: 'var(--white)',
    color: 'var(--lichen-900)',
  },
  darkGround: {
    display: 'block',
    borderRadius: 'var(--radius-xs)',
    background: 'var(--ceramic-800)',
    color: 'var(--ceramic-50)',
  },
  chip: {
    display: 'block',
    height: '2rem',
    borderRadius: 'var(--radius-xs)',
    boxShadow: 'inset 0 0 0 1px color-mix(in srgb, currentColor 14%, transparent)',
  },
} satisfies Record<string, CSSProperties>;

function Swatch({ token, value, ground }: { token: string; value: string; ground: CSSProperties }) {
  // A shadow token is shown as the shadow of a chip on its mode's surface.
  const paint = token.startsWith('--shadow-')
    ? { boxShadow: value, background: ground.background }
    : { background: value };
  return (
    <>
      <span style={ground}>
        <span style={{ ...styles.chip, ...paint }} />
      </span>
      <Text variant="code" style={styles.value}>
        {shortValue(value)}
      </Text>
    </>
  );
}

function TokenSheet() {
  return (
    <div style={styles.page}>
      <Text variant="body" style={styles.intro}>
        Components read only these tokens. Garden follows the browser: the light values apply by
        default, and the dark values replace them when the browser prefers a dark color scheme. This
        page itself uses the tokens, so it follows that setting, or Storybook's Theme toolbar.
      </Text>
      {light.groups.map((group) => (
        <table key={group.name} style={styles.table}>
          <caption style={styles.caption}>
            <Text variant="title-3" as="span">
              {group.name}
            </Text>
          </caption>
          <colgroup>
            <col style={{ width: '24%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '19%' }} />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" style={styles.th}>
                <Text variant="overline">Token</Text>
              </th>
              <th scope="col" style={styles.th}>
                <Text variant="overline">Light</Text>
              </th>
              <th scope="col" style={styles.th}>
                <Text variant="overline">Dark</Text>
              </th>
              <th scope="col" style={styles.th}>
                <Text variant="overline">Use</Text>
              </th>
            </tr>
          </thead>
          <tbody>
            {group.tokens.map((token) => {
              const lightValue = light.values.get(token);
              const darkValue = dark.values.get(token);
              return (
                <tr key={token}>
                  <th scope="row" style={{ ...styles.td, textAlign: 'start' }}>
                    <Text variant="code">{token}</Text>
                  </th>
                  <td style={styles.td}>
                    {lightValue && (
                      <Swatch token={token} value={lightValue.value} ground={styles.lightGround} />
                    )}
                  </td>
                  <td style={styles.td}>
                    {darkValue && (
                      <Swatch token={token} value={darkValue.value} ground={styles.darkGround} />
                    )}
                  </td>
                  <td style={styles.td}>
                    <Text variant="body-sm" style={styles.note}>
                      {[lightValue?.note, darkValue?.note].filter(Boolean).join('. At night: ')}
                    </Text>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ))}
    </div>
  );
}

const meta = {
  title: 'Foundations/Semantic tokens',
  parameters: { canvas: { padding: 'var(--space-8)' } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const primitives = new Set(
  [...colorsCss.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].flatMap(([, variable]) => variable ?? []),
);

export const Tokens: Story = {
  render: () => <TokenSheet />,
  play: async ({ step }) => {
    const lightTokens = [...light.values.keys()];
    const darkTokens = [...dark.values.keys()];

    await step('tokens.css parses into groups of tokens', async () => {
      await expect(light.groups.length).toBeGreaterThan(0);
      await expect(lightTokens.length).toBeGreaterThan(0);
      await expect(light.groups.flatMap((group) => group.tokens)).toEqual(lightTokens);
    });
    await step('Every light token has a dark value, and the other way round', async () => {
      await expect(lightTokens.filter((token) => !dark.values.has(token))).toEqual([]);
      await expect(darkTokens.filter((token) => !light.values.has(token))).toEqual([]);
    });
    await step('Every light token says what it is for', async () => {
      await expect(lightTokens.filter((token) => !light.values.get(token)?.note)).toEqual([]);
    });
    await step('Tokens point only at colors defined in colors.css', async () => {
      const referenced = [...tokensCss.matchAll(/var\((--[a-z0-9-]+)\)/g)].flatMap(
        ([, variable]) => variable ?? [],
      );
      await expect(referenced.filter((variable) => !primitives.has(variable))).toEqual([]);
    });
  },
};
