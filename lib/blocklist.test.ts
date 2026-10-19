import { describe, expect, it } from 'vitest';
import {
  BLOCKED_PAGE_PATH,
  addSite,
  isBlocked,
  normalizeHostname,
  removeSite,
  restoreSite,
  setSiteEnabled,
  toRedirectRules,
} from './blocklist';
import type { BlockedSite } from './blocklist';

const addedAt = Date.UTC(2026, 9, 12);

function site(hostname: string, enabled = true): BlockedSite {
  return { hostname, addedAt, enabled };
}

describe('normalizeHostname', () => {
  it.each([
    ['youtube.com', 'youtube.com'],
    ['https://www.YouTube.com/watch?v=1', 'youtube.com'],
    ['http://news.site', 'news.site'],
    ['www.news.site', 'news.site'],
    ['  News.Site  ', 'news.site'],
    ['news.site:8080/path#top', 'news.site'],
    ['m.news.site', 'm.news.site'],
  ])('reads %j as %j', (input, expected) => {
    expect(normalizeHostname(input)).toBe(expected);
  });

  it.each(['', '   ', 'https://', 'not a site', 'www.'])('returns null for %j', (input) => {
    expect(normalizeHostname(input)).toBeNull();
  });
});

describe('isBlocked', () => {
  const sites = [site('youtube.com'), site('news.site', false)];

  it('blocks a resting site and its subdomains', () => {
    expect(isBlocked('https://youtube.com/', sites)).toBe(true);
    expect(isBlocked('https://www.youtube.com/watch?v=1', sites)).toBe(true);
    expect(isBlocked('https://m.youtube.com/', sites)).toBe(true);
  });

  it('ignores a lookalike that only ends in the same letters', () => {
    expect(isBlocked('https://notyoutube.com/', sites)).toBe(false);
  });

  it('lets through a site that is switched off', () => {
    expect(isBlocked('https://news.site/', sites)).toBe(false);
  });

  it('lets through a URL that does not parse', () => {
    expect(isBlocked('not a url', sites)).toBe(false);
  });
});

describe('addSite', () => {
  const now = Date.UTC(2026, 9, 17);
  const sites = [site('news.site'), site('video.site')];

  it('puts the new site first, resting, added now', () => {
    const result = addSite(sites, 'https://www.Social.site/feed', now);
    expect(result).toEqual({
      ok: true,
      site: { hostname: 'social.site', addedAt: now, enabled: true },
      sites: [{ hostname: 'social.site', addedAt: now, enabled: true }, ...sites],
    });
  });

  it('leaves the given list unchanged', () => {
    const before = structuredClone(sites);
    addSite(sites, 'social.site', now);
    expect(sites).toEqual(before);
  });

  it('rejects a name without a dot, catching typos like "youtube"', () => {
    expect(addSite(sites, 'youtube', now)).toEqual({
      ok: false,
      reason: 'invalid',
      hostname: 'youtube',
    });
  });

  it('rejects input that is not a hostname', () => {
    expect(addSite(sites, '   ', now)).toEqual({ ok: false, reason: 'invalid', hostname: null });
  });

  it('rejects a site already on the list, after normalizing', () => {
    expect(addSite(sites, 'WWW.News.site', now)).toEqual({
      ok: false,
      reason: 'duplicate',
      hostname: 'news.site',
    });
  });
});

describe('removeSite', () => {
  it('returns a new list without the site', () => {
    const sites = [site('news.site'), site('video.site')];
    const result = removeSite(sites, 'news.site');
    expect(result).toEqual([site('video.site')]);
    expect(sites).toHaveLength(2);
  });

  it('returns the same sites when the hostname is not listed', () => {
    const sites = [site('news.site')];
    const result = removeSite(sites, 'video.site');
    expect(result).toEqual(sites);
    expect(result).not.toBe(sites);
  });
});

describe('restoreSite', () => {
  it('puts the site back where it was, as it was', () => {
    const sites = [site('news.site'), site('video.site')];
    const removed = site('social.site', false);
    const result = restoreSite(sites, removed, 1);
    expect(result).toEqual([site('news.site'), removed, site('video.site')]);
    expect(sites).toHaveLength(2);
  });

  it('undoes removeSite', () => {
    const sites = [site('news.site'), site('social.site', false), site('video.site')];
    const index = 1;
    const removed = sites[index];
    if (removed === undefined) throw new Error('No site at index');
    expect(restoreSite(removeSite(sites, removed.hostname), removed, index)).toEqual(sites);
  });

  it('puts the site last when the list has grown shorter', () => {
    const result = restoreSite([site('news.site')], site('video.site'), 4);
    expect(result).toEqual([site('news.site'), site('video.site')]);
  });

  it('leaves a site that is back on the list already as it is', () => {
    const sites = [site('news.site'), site('video.site')];
    const result = restoreSite(sites, site('video.site', false), 0);
    expect(result).toEqual(sites);
    expect(result).not.toBe(sites);
  });
});

describe('setSiteEnabled', () => {
  it('switches only the given site, in a new list', () => {
    const sites = [site('news.site'), site('video.site')];
    const result = setSiteEnabled(sites, 'video.site', false);
    expect(result).toEqual([site('news.site'), site('video.site', false)]);
    expect(sites[1]?.enabled).toBe(true);
    // Untouched sites keep their objects.
    expect(result[0]).toBe(sites[0]);
  });
});

describe('toRedirectRules', () => {
  it('redirects top-level navigations to each resting site, ids from 1 in list order', () => {
    const rules = toRedirectRules([site('news.site'), site('off.site', false), site('video.site')]);
    expect(rules).toEqual([
      {
        id: 1,
        condition: { requestDomains: ['news.site'], resourceTypes: ['main_frame'] },
        action: {
          type: 'redirect',
          redirect: { extensionPath: `${BLOCKED_PAGE_PATH}?site=news.site` },
        },
      },
      {
        id: 2,
        condition: { requestDomains: ['video.site'], resourceTypes: ['main_frame'] },
        action: {
          type: 'redirect',
          redirect: { extensionPath: `${BLOCKED_PAGE_PATH}?site=video.site` },
        },
      },
    ]);
  });

  it('URL-encodes the hostname in the blocked page path', () => {
    const [rule] = toRedirectRules([site('a&b.site')]);
    expect(rule?.action.redirect?.extensionPath).toBe('/blocked.html?site=a%26b.site');
  });

  it('has no rules when nothing is resting', () => {
    expect(toRedirectRules([site('news.site', false)])).toEqual([]);
    expect(toRedirectRules([])).toEqual([]);
  });
});
