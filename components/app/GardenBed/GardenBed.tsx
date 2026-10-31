import { useId } from 'react';
import { Button } from '@/components/base/Button';
import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';
import './GardenBed.css';

type GardenBedProps =
  | {
      /** Offers the tab the user is on. */
      mode: 'suggest';
      /** The tab's hostname. */
      hostname: string;
      /** Called when the user presses "Set it aside". */
      onSetAside: () => void;
    }
  | {
      /** Says the garden is empty, and focuses the add field when clicked. */
      mode: 'prompt';
      /** The id of the add field. */
      inputId: string;
    }
  | {
      /** Decoration under a short list, with no copy, hidden from screen readers. */
      mode: 'quiet';
    };

/** The most sites the bed still shows under; with more, the list has the space. */
const maxSitesWithBed = 3;

/**
 * Which bed goes below a list of this many sites, given the current tab's site,
 * if it has one. Null when the list needs the space.
 */
export function gardenBedMode(
  siteCount: number,
  tabSite: string | null,
): GardenBedProps['mode'] | null {
  if (siteCount > maxSitesWithBed) return null;
  if (siteCount > 0) return 'quiet';
  return tabSite === null ? 'prompt' : 'suggest';
}

/** Evenly spaced rake lines, down the height of the drawing. */
const rakeLines = Array.from({ length: 21 }, (_, index) => 14 + index * 12);

/** Two stones, each with rings raked around it in a clearing of plain sand. */
const stones = [
  { cx: 238, cy: 80, radius: 13, clearing: 50, rings: [20, 28, 36, 44] },
  { cx: 84, cy: 168, radius: 8, clearing: 32, rings: [14, 20, 26] },
];

/** Slices rather than stretches, so the stones stay round at any size. */
function Drawing() {
  return (
    <svg
      aria-hidden="true"
      className="garden-bed__drawing"
      viewBox="0 0 332 260"
      preserveAspectRatio="xMidYMid slice"
    >
      {rakeLines.map((y) => (
        <path key={y} className="garden-bed__rake" d={`M0 ${String(y)}H332`} />
      ))}
      {stones.map(({ cx, cy, radius, clearing, rings }) => (
        <g key={cx}>
          <circle className="garden-bed__clearing" cx={cx} cy={cy} r={clearing} />
          {rings.map((ring) => (
            <circle key={ring} className="garden-bed__ring" cx={cx} cy={cy} r={ring} />
          ))}
          <circle className="garden-bed__stone" cx={cx} cy={cy} r={radius} />
        </g>
      ))}
    </svg>
  );
}

/** The card offering the current tab; its button is described by the hostname beside it. */
function TabCard({ hostname, onSetAside }: { hostname: string; onSetAside: () => void }) {
  const hostnameId = useId();

  return (
    <Stack
      direction="horizontal"
      align="center"
      gap="$3"
      p-y="$3"
      p-l="$4"
      p-r="$3"
      className="garden-bed__card"
    >
      <Stack gap="$0_5" className="garden-bed__tab">
        <Text variant="caption" as="p" className="garden-bed__caption">
          The tab you’re on
        </Text>
        <Text
          id={hostnameId}
          variant="body"
          as="p"
          title={hostname}
          className="garden-bed__hostname"
        >
          {hostname}
        </Text>
      </Stack>
      <Button variant="secondary" size="compact" aria-describedby={hostnameId} onClick={onSetAside}>
        Set it aside
      </Button>
    </Stack>
  );
}

/**
 * The space under the popup's list, drawn like a raked sand garden. It fills what
 * its flex column leaves. An empty garden gets the tab the user is on to set
 * aside (`suggest`), or a line saying where sites will rest (`prompt`). Under a
 * short list it is only decoration (`quiet`), so a configured popup stays quiet.
 *
 * It has no motion of its own: the page changes it inside a view transition,
 * whose cross-fade the popup stills under reduced motion.
 */
export function GardenBed(props: GardenBedProps) {
  switch (props.mode) {
    case 'suggest':
      return (
        <div className="garden-bed garden-bed--suggest">
          <Drawing />
          <TabCard hostname={props.hostname} onSetAside={props.onSetAside} />
        </div>
      );
    case 'prompt':
      return (
        <label htmlFor={props.inputId} className="garden-bed garden-bed--prompt">
          <Drawing />
          {/* Spans, as a label only takes phrasing content. */}
          <span className="garden-bed__prompt">
            <Text variant="title-3" as="span">
              Nothing set aside yet
            </Text>
            <Text variant="body-sm" as="span" className="garden-bed__prompt-line">
              The sites you add will rest here.
            </Text>
          </span>
        </label>
      );
    case 'quiet':
      return (
        <div aria-hidden="true" className="garden-bed garden-bed--quiet">
          <Drawing />
        </div>
      );
  }
}
