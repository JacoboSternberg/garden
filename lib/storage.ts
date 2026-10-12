// Extension storage definitions: the bridge between the popup, background and
// content scripts. Framework-free; see lib/blocklist.ts.
import type { BlockedSite } from './blocklist';

/** The user's block list, in the order sites were added. */
export const blockedSites = storage.defineItem<BlockedSite[]>('local:blockedSites', {
  fallback: [],
});
