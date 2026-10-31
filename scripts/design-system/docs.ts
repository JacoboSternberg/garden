// Each component's guidelines and props, read from its TypeScript the way
// Storybook's props tables are (react-docgen-typescript), so the Design System
// says what Storybook says.
import { join } from 'node:path';
import docgen from 'react-docgen-typescript';
import type { ComponentDoc, PropItem } from 'react-docgen-typescript';

const parser = docgen.withCustomConfig('tsconfig.json', {
  // Garden's own props, not the inherited HTML attributes.
  propFilter: (prop) => !prop.parent?.fileName.includes('node_modules'),
  shouldExtractLiteralValuesFromEnum: true,
  shouldRemoveUndefinedFromOptional: true,
  savePropValueAsString: true,
});

function typeOf(prop: PropItem): string {
  const values: unknown = prop.type.value;
  if (prop.type.name === 'enum' && Array.isArray(values)) {
    return values
      .map((option: unknown) =>
        typeof option === 'object' && option !== null && 'value' in option
          ? String(option.value)
          : '',
      )
      .join(' | ');
  }
  return prop.type.raw ?? prop.type.name;
}

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\n+/g, ' ');

export type ComponentDocs = { readme: string; declaration: string };

export function documentComponent(
  root: string,
  folder: string,
  name: string,
  storyNames: string[],
): ComponentDocs {
  const file = `${folder}/${name}.tsx`;
  const doc: ComponentDoc | undefined = parser
    .parse(join(root, file))
    .find((d) => d.displayName === name);
  const description = doc?.description.trim() || `Garden's ${name}.`;
  const props = Object.values(doc?.props ?? {}).sort(
    (a, b) => Number(b.required) - Number(a.required),
  );

  const table = props.length
    ? [
        '| Prop | Type | Default | Description |',
        '| --- | --- | --- | --- |',
        ...props.map((p) => {
          // react-docgen-typescript types defaultValue as `any`; with
          // savePropValueAsString it holds { value: string }.
          const fallback = (p.defaultValue as { value?: string } | null)?.value;
          const defaultCell = fallback === undefined ? '' : `\`${cell(fallback)}\``;
          return `| \`${p.name}\`${p.required ? '' : '?'} | \`${cell(typeOf(p))}\` | ${defaultCell} | ${cell(p.description)} |`;
        }),
      ].join('\n')
    : 'No props of its own.';

  const readme = [
    `# ${name}`,
    '',
    description,
    '',
    '## Props',
    '',
    table,
    '',
    '## States',
    '',
    `The preview shows its Storybook stories: ${storyNames.join(', ')}.`,
    '',
    `Source: \`${file}\`. Generated from the code by \`pnpm design:build\`; change the component, not this page.`,
    '',
  ].join('\n');

  const declaration = [
    `/** ${description.replace(/\n+/g, ' ')} */`,
    `export interface ${name}Props {`,
    ...props.flatMap((p) => [
      ...(p.description ? [`  /** ${p.description.replace(/\n+/g, ' ')} */`] : []),
      `  ${/^[\w$]+$/.test(p.name) ? p.name : `'${p.name}'`}${p.required ? '' : '?'}: ${typeOf(p)};`,
    ]),
    '}',
    `export declare function ${name}(props: ${name}Props): JSX.Element;`,
    '',
  ].join('\n');

  return { readme, declaration };
}
