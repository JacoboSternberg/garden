import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import type { BlockedSite } from './blocklist';
import { blockedSites } from './storage';

const addedAt = Date.UTC(2026, 9, 12);

/** Writes the block list as an older version stored it, with WXT's version key beside it. */
async function seedVersion1(value: unknown) {
  await fakeBrowser.storage.local.set({ blockedSites: value, blockedSites$: { v: 1 } });
}

beforeEach(() => {
  fakeBrowser.reset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('blockedSites', () => {
  it('is an empty list before anything is stored', async () => {
    await expect(blockedSites.getValue()).resolves.toEqual([]);
  });

  it('reads back the list it stored, in order, at the latest version', async () => {
    const sites: BlockedSite[] = [
      { hostname: 'social.site', addedAt, enabled: true },
      { hostname: 'news.site', addedAt, enabled: false },
    ];
    await blockedSites.setValue(sites);
    await expect(blockedSites.getValue()).resolves.toEqual(sites);
    // A new list is stored as version 2, so the migration never runs on it.
    await expect(blockedSites.getMeta()).resolves.toEqual({ v: 2 });
  });

  describe('migration to version 2', () => {
    it('keeps every site resting, since every version 1 site was', async () => {
      await seedVersion1([
        { hostname: 'news.site', addedAt },
        { hostname: 'video.site', addedAt },
      ]);
      await blockedSites.migrate();
      await expect(blockedSites.getValue()).resolves.toEqual([
        { hostname: 'news.site', addedAt, enabled: true },
        { hostname: 'video.site', addedAt, enabled: true },
      ]);
      await expect(blockedSites.getMeta()).resolves.toEqual({ v: 2 });
    });

    it('empties the list, and says why, when the stored list is malformed', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      // Not a list, so the migration's `map` throws.
      await seedVersion1({ hostname: 'news.site', addedAt });
      await blockedSites.migrate();
      await expect(blockedSites.getValue()).resolves.toEqual([]);
      expect(error).toHaveBeenCalledWith(
        'Garden: could not migrate the block list, so it was emptied',
        expect.any(TypeError),
      );
    });
  });
});
