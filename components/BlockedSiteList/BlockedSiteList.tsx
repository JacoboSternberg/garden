import { Stack } from '@/components/Stack';
import { SwitchRow } from '@/components/SwitchRow';
import type { BlockedSite } from '@/lib/blocklist';
import './BlockedSiteList.css';

interface BlockedSiteListProps {
  /** The block list, one row per site, in the order given. */
  sites: readonly BlockedSite[];
  /** Called with the site and whether it should now be resting. */
  onToggle: (hostname: string, enabled: boolean) => void;
}

/**
 * The sites in the garden, one row each with a switch: on is resting, off is
 * open for now. Rows are divided by a --border-subtle line. The list scrolls
 * inside the space it is given.
 */
export function BlockedSiteList({ sites, onToggle }: BlockedSiteListProps) {
  return (
    <Stack as="ul" p="$0" m="$0" className="blocked-site-list">
      {sites.map((site) => (
        <li key={site.hostname}>
          <SwitchRow
            label={site.hostname}
            description={site.enabled ? 'Resting' : 'Open'}
            checked={site.enabled}
            onCheckedChange={(enabled) => {
              onToggle(site.hostname, enabled);
            }}
          />
        </li>
      ))}
    </Stack>
  );
}
