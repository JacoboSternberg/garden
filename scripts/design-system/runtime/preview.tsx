// Renders a component's Storybook stories in its Design System card, so the
// card shows the same states as Storybook from the same code. Each card's
// preview.html calls `Garden.mountPreview(element, 'Button')`.
import { Component } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './preview.css';

type Args = Record<string, unknown>;

/** The parts of a story (or a meta) the previews use. */
type StoryLike = {
  name?: string;
  args?: Args;
  render?: (args: Args, context: { args: Args }) => ReactNode;
  parameters?: { canvas?: { maxWidth?: string; padding?: string; centered?: boolean } };
  globals?: { theme?: string };
};

export type PreviewEntry = {
  /** The component, rendered with the story's args when the story has no `render`. */
  component: (props: Args) => ReactNode;
  /** The component's stories module: its default export is the meta. */
  stories: Record<string, unknown>;
  /** The stories' export names in source order, as Storybook lists them. */
  order: string[];
};

function isStory(value: unknown): value is StoryLike {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Storybook's own naming: LongHostname → "Long Hostname". */
function storyName(exportName: string, story: StoryLike): string {
  return story.name ?? exportName.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

/** Keeps one broken story from blanking the rest of the card. */
class StoryBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  override state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override render() {
    if (this.state.error) {
      return <p className="garden-preview__error">This story didn’t render in the card.</p>;
    }
    return this.props.children;
  }
}

/** Calls the story's render inside a component, so stories that use hooks work. */
function StoryView({ render, args }: { render: NonNullable<StoryLike['render']>; args: Args }) {
  return render(args, { args });
}

function Stories({ entry }: { entry: PreviewEntry }) {
  const metaExport = entry.stories.default;
  const meta = isStory(metaExport) ? metaExport : {};

  return entry.order
    .map((exportName) => [exportName, entry.stories[exportName]] as const)
    .filter((pair): pair is [string, StoryLike] => isStory(pair[1]))
    .map(([exportName, story]) => {
      const args = { ...meta.args, ...story.args };
      const render = story.render ?? meta.render ?? ((props: Args) => entry.component(props));
      const canvas = { ...meta.parameters?.canvas, ...story.parameters?.canvas };
      const theme = story.globals?.theme ?? meta.globals?.theme;
      const frame: CSSProperties = {
        maxWidth: canvas.maxWidth,
        padding: canvas.padding,
        ...(canvas.centered && { display: 'flex', justifyContent: 'center' }),
      };

      return (
        <section
          key={exportName}
          className="garden-preview__story"
          // A story pinned to a theme (the Dark stories) keeps it whatever the page shows.
          data-theme={theme === 'light' || theme === 'dark' ? theme : undefined}
        >
          <p className="garden-preview__name">{storyName(exportName, story)}</p>
          <div style={frame}>
            <StoryBoundary>
              <StoryView render={render} args={args} />
            </StoryBoundary>
          </div>
        </section>
      );
    });
}

export function createPreview(entries: Record<string, PreviewEntry>) {
  return function mountPreview(element: Element, name: string): void {
    const entry = entries[name];
    if (entry === undefined) {
      element.textContent = `No preview for ${name}.`;
      return;
    }
    element.classList.add('garden-preview');
    createRoot(element).render(<Stories entry={entry} />);
  };
}
