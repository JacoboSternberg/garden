// Extension storage definitions: the bridge between the popup, background and
// content scripts. Framework-free; see lib/blocklist.ts.
import type { BlockedSite } from './blocklist';

/** A site as stored before each one could be switched off (version 1). */
type SiteWithoutEnabled = Omit<BlockedSite, 'enabled'>;

/**
 * Wraps a block-list migration so that if it throws, the list is emptied.
 *
 * WXT only logs a failed migration and then reads the old, unmigrated value,
 * which the rest of Garden would misread (e.g. a site without `enabled` counts
 * as switched off, so it would stop being blocked while the popup still listed
 * it). An empty list is wrong in a way the user can see and fix by adding sites
 * again, and it keeps what the popup shows and what the background blocks
 * the same. Wrap every migration of `blockedSites` in this.
 */
function orEmptyList<Old>(migrate: (old: Old) => BlockedSite[]): (old: Old) => BlockedSite[] {
  return (old) => {
    try {
      return migrate(old);
    } catch (error: unknown) {
      console.error('Garden: could not migrate the block list, so it was emptied', error);
      return [];
    }
  };
}

/** The user's block list, in the order sites were added. */
export const blockedSites = storage.defineItem<BlockedSite[]>('local:blockedSites', {
  fallback: [],
  version: 2,
  migrations: {
    // Every site already on the list was resting, so it stays that way.
    2: orEmptyList((sites: SiteWithoutEnabled[]) =>
      sites.map((site) => ({ ...site, enabled: true })),
    ),
  },
});
