// Turns Garden's stylesheets into the Design System's tokens.json, reading
// them line by line as the Foundations stories do: one declaration per line,
// with its usage in a trailing comment.
import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Declaration = { name: string; value: string; comment?: string };
type TokenEntry = { name: string; value: string | Record<string, string>; usage: string };
type TypeStyle = {
  name: string;
  fontSize: string;
  lineHeight?: string;
  fontWeight?: number;
  letterSpacing?: string;
  usage: string;
};

const declarationLine = /^\s*--([\w-]+):\s*(.+?);\s*(?:\/\*\s*(.*?)\s*\*\/)?\s*$/;

function declarations(css: string): Declaration[] {
  return css.split('\n').flatMap((line) => {
    const match = declarationLine.exec(line);
    if (!match) return [];
    const [, name = '', value = '', comment] = match;
    return [{ name, value, comment }];
  });
}

/** A value the page reads as a color: a hex, or `var(--x)` as the alias `{x}`. */
function colorValue(value: string): string | undefined {
  if (/^#[0-9a-f]{3,8}$/i.test(value)) return value.toLowerCase();
  const alias = /^var\(--([\w-]+)\)$/.exec(value);
  return alias ? `{${alias[1] ?? ''}}` : undefined;
}

/**
 * A box-shadow with literal colors, as the page reads shadows: no `var()` or
 * `color-mix()`. `color-mix(in srgb, var(--x) N%, transparent)` becomes x's
 * hex at N% opacity, which is the same color. Throws on anything else, so a
 * shadow is never published half-resolved.
 */
function shadowValue(name: string, value: string, hexes: Map<string, string>): string {
  const literal = value.replace(
    /color-mix\(in srgb, var\(--([\w-]+)\) ([\d.]+)%, transparent\)/g,
    (_, base: string, percent: string) => {
      const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(hexes.get(base) ?? '');
      if (!hex) throw new Error(`--${name}: --${base} isn't a #rrggbb color in colors.css`);
      const [r, g, b] = hex.slice(1).map((pair) => parseInt(pair, 16));
      return `rgba(${String(r)}, ${String(g)}, ${String(b)}, ${String(Number(percent) / 100)})`;
    },
  );
  if (/var\(|color-mix\(/.test(literal)) {
    throw new Error(
      `--${name}: only color-mix(in srgb, var(--color) N%, transparent) can be resolved, in ${value}`,
    );
  }
  return literal;
}

const families: Record<string, string> = {
  lichen: 'Lichen, the neutral stone scale',
  sage: 'Sage, the muted green fills',
  leaf: 'Leaf, the primary green',
  bark: 'Bark, the supporting warm brown',
  slate: 'Slate, the supporting blue',
  ceramic: 'Ceramic, the dark-mode neutral',
  lantern: 'Lantern, the dark-mode warm glow',
  glaze: 'Glaze, a tinted dark for dark mode',
  white: 'White',
};

function baseUsage({ name, comment }: Declaration): string {
  const family = families[name.split('-')[0] ?? ''] ?? 'Base value';
  const original = comment === '★' ? ' An original Garden 1 or Zen rock moodboard value.' : '';
  const note = comment && comment !== '★' ? ` ${comment}.` : '';
  return `${family}.${note}${original} A base value: components read the semantic tokens, never this.`;
}

export type TokensResult = {
  tokens: object;
  /** tokens.css: every variable for both themes, and an `@font-face` per font file. */
  css: string;
  /** Semantic tokens tokens.json can't hold (gradients, `transparent`, display values), as CSS. */
  extrasCss: string;
  /** What didn't make it into tokens.json, for the README's note. */
  skipped: string[];
};

export function buildTokens(root: string, outDir: string, meta: object): TokensResult {
  const read = (path: string) => readFileSync(join(root, path), 'utf8');

  // Colors: the semantic tokens first, by role, then the base scales they point at.
  const [lightCss = '', darkCss = ''] = read('assets/tokens.css').split(
    '@media (prefers-color-scheme: dark)',
  );
  const dark = new Map(declarations(darkCss).map((d) => [d.name, d]));
  const baseColors = declarations(read('assets/colors.css'));
  const hexes = new Map(baseColors.map((d) => [d.name, d.value.toLowerCase()]));
  const colorTokens: TokenEntry[] = [];
  const shadowTokens: TokenEntry[] = [];
  const extras: { name: string; light: string; dark: string }[] = [];

  for (const light of declarations(lightCss)) {
    const night = dark.get(light.name);
    const darkNote = night?.comment ? ` Dark mode: ${night.comment}.` : '';
    const usage = `${light.comment ?? ''}.${darkNote}`.replace(/^\./, '');
    // Shadows get their own section on the page, with their colors resolved.
    if (light.name.startsWith('shadow-')) {
      shadowTokens.push({
        name: light.name,
        value: {
          light: shadowValue(light.name, light.value, hexes),
          dark: shadowValue(light.name, night?.value ?? light.value, hexes),
        },
        usage,
      });
      continue;
    }
    const lightValue = colorValue(light.value);
    const darkValue = night ? colorValue(night.value) : lightValue;
    if (lightValue === undefined || darkValue === undefined) {
      extras.push({ name: light.name, light: light.value, dark: night?.value ?? light.value });
      continue;
    }
    colorTokens.push({ name: light.name, value: { light: lightValue, dark: darkValue }, usage });
  }

  for (const base of baseColors) {
    const value = colorValue(base.value);
    if (value !== undefined) colorTokens.push({ name: base.name, value, usage: baseUsage(base) });
  }

  // Spacing, with the px value from each line's comment.
  const spacingCss = declarations(read('assets/spacing.css'));
  const spacing = spacingCss.map((d) => ({
    name: d.name,
    value: d.value,
    usage: `${d.comment ?? d.value} at the default font size. Through Box and Stack as $${d.name.replace('space-', '')}.`,
  }));

  // Radii, with the px value and their uses from each line's comment ("6px: link buttons").
  const radiusCss = declarations(read('assets/radius.css'));
  const radius = radiusCss.map((d) => {
    const [, px, uses = d.comment ?? ''] = /^(\d+px): (.*)$/.exec(d.comment ?? '') ?? [];
    const size = px ? `${px} at the default font size. ` : '';
    return {
      name: d.name,
      value: d.value,
      usage: `${size}${uses[0]?.toUpperCase() ?? ''}${uses.slice(1)}.`,
    };
  });

  // Type: the font stacks, the latin file of each variable font, and the scale in Text.css.
  const fontsCss = read('assets/fonts.css');
  const fontStacks = declarations(fontsCss);
  const familyStacks = Object.fromEntries(
    fontStacks.map((d) => [d.name.replace('font-', ''), d.value]),
  );
  const fonts = [
    ...fontsCss.matchAll(/@import '(@fontsource-variable\/([\w-]+))\/wght\.css';/g),
  ].map(([, pkg = '', slug = '']) => {
    const css = readFileSync(join(root, 'node_modules', pkg, 'wght.css'), 'utf8');
    const face = css.split(`/* ${slug}-latin-wght-normal */`)[1]?.split('}')[0] ?? '';
    const field = (property: string) =>
      new RegExp(`${property}:\\s*'?([^';]+)'?;`).exec(face)?.[1] ?? '';
    const file = `${slug}-latin-wght-normal.woff2`;
    copyFileSync(join(root, 'node_modules', pkg, 'files', file), join(outDir, 'fonts', file));
    return {
      family: field('font-family'),
      file: `fonts/${file}`,
      weight: field('font-weight'),
      style: field('font-style'),
    };
  });

  const groupNames: Record<string, string> = {
    display: 'Display',
    interface: 'Interface',
    technical: 'Technical',
  };
  const groups = new Map<string, TypeStyle[]>();
  for (const [, name = '', body = ''] of read('components/base/Text/Text.css').matchAll(
    /\.text--([\w-]+) \{([^}]*)\}/g,
  )) {
    const property = (prop: string) => new RegExp(`${prop}:\\s*([^;]+);`).exec(body)?.[1];
    const family = /var\(--font-(\w+)\)/.exec(property('font-family') ?? '')?.[1] ?? 'interface';
    const comment = /\/\*\s*([\s\S]*?)\s*\*\//.exec(body)?.[1]?.replace(/\s+/g, ' ') ?? '';
    const weight = property('font-weight');
    const style: TypeStyle = {
      name,
      fontSize: property('font-size') ?? '1rem',
      lineHeight: property('line-height'),
      fontWeight: weight === undefined ? undefined : Number(weight),
      letterSpacing: property('letter-spacing'),
      usage: `${comment} <Text variant="${name}">.`,
    };
    groups.set(family, [...(groups.get(family) ?? []), style]);
  }

  const tokens = {
    name: 'Garden',
    version: 1,
    meta,
    color: {
      themes: [
        { id: 'light', name: 'Light' },
        { id: 'dark', name: 'Dark' },
      ],
      tokens: colorTokens,
    },
    type: {
      fonts,
      families: familyStacks,
      groups: [...groups].map(([family, styles]) => ({
        name: groupNames[family] ?? family,
        family,
        styles,
      })),
    },
    spacing: { tokens: spacing },
    radius: { tokens: radius },
    ...(shadowTokens.length > 0 && { shadow: { tokens: shadowTokens } }),
  };

  // The page compiles tokens.json to `:root, [data-theme="light"]` and
  // `[data-theme="dark"]`, so the extras follow the same selectors.
  const block = (selector: string, theme: 'light' | 'dark') =>
    `${selector} {\n${extras.map((e) => `  --${e.name}: ${e[theme]};`).join('\n')}\n}`;
  const extrasCss = [
    '/* Semantic tokens tokens.json cannot hold, from assets/tokens.css. */',
    block(':root,\n[data-theme="light"]', 'light'),
    block('[data-theme="dark"]', 'dark'),
  ].join('\n');

  // tokens.css, for designs and pages that use the system: the stylesheets'
  // own values, extras included, under the theme selectors the page uses, and
  // the fonts by their path next to it, so a copy of the folder keeps working.
  const rule = (selector: string, lines: string[]) =>
    `${selector} {\n${lines.map((line) => `  ${line}`).join('\n')}\n}`;
  const variables = (list: Declaration[]) => list.map((d) => `--${d.name}: ${d.value};`);
  const css = [
    '/* Garden tokens, built from assets/*.css by pnpm design:build. Change those, not this file.',
    '   Load it before components/bundle.css, and set data-theme="light" or "dark" on a parent. */',
    ...fonts.map((font) =>
      rule('@font-face', [
        `font-family: '${font.family}';`,
        `src: url('${font.file}') format('woff2');`,
        `font-weight: ${font.weight};`,
        `font-style: ${font.style};`,
        'font-display: swap;',
      ]),
    ),
    rule(':root', variables([...baseColors, ...spacingCss, ...radiusCss, ...fontStacks])),
    rule(':root,\n[data-theme="light"]', [
      'color-scheme: light;',
      ...variables(declarations(lightCss)),
    ]),
    rule('[data-theme="dark"]', ['color-scheme: dark;', ...variables(declarations(darkCss))]),
    '',
  ].join('\n');

  return {
    tokens,
    css,
    extrasCss,
    skipped: extras.map((e) => `--${e.name}`),
  };
}
