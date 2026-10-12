// Shared block-list logic. Framework-free on purpose: imported by the background
// script, content scripts and the React pages alike. Do not import React here.

export interface BlockedSite {
  /** Normalized hostname without a leading "www.", e.g. "youtube.com". */
  hostname: string;
  /** When the site was added, in epoch milliseconds. */
  addedAt: number;
}

/**
 * Turns user input or a full URL into a comparable hostname.
 * "https://www.YouTube.com/watch?v=1" and "youtube.com" both become "youtube.com".
 * Returns null when the input isn't a usable hostname.
 */
export function normalizeHostname(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (trimmed === '') return null;

  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//.test(trimmed);
  try {
    const { hostname } = new URL(hasScheme ? trimmed : `https://${trimmed}`);
    const withoutWww = hostname.replace(/^www\./, '');
    return withoutWww === '' ? null : withoutWww;
  } catch {
    return null;
  }
}

/** True when the URL's host is a blocked site or one of its subdomains. */
export function isBlocked(url: string, sites: readonly BlockedSite[]): boolean {
  const hostname = normalizeHostname(url);
  if (hostname === null) return false;

  return sites.some(
    (site) => hostname === site.hostname || hostname.endsWith(`.${site.hostname}`),
  );
}

export type AddSiteResult =
  | { ok: true; site: BlockedSite; sites: BlockedSite[] }
  | { ok: false; reason: 'invalid' | 'duplicate'; hostname: string | null };

/**
 * Returns a new list with the site from `input` appended.
 * Rejects input that isn't a hostname with a dot (catches "youtube" typos)
 * and hostnames already on the list.
 */
export function addSite(
  sites: readonly BlockedSite[],
  input: string,
  now: number = Date.now(),
): AddSiteResult {
  const hostname = normalizeHostname(input);
  if (hostname === null || !hostname.includes('.')) {
    return { ok: false, reason: 'invalid', hostname };
  }
  if (sites.some((site) => site.hostname === hostname)) {
    return { ok: false, reason: 'duplicate', hostname };
  }

  const site: BlockedSite = { hostname, addedAt: now };
  return { ok: true, site, sites: [...sites, site] };
}

/** Returns a new list without the given hostname. */
export function removeSite(sites: readonly BlockedSite[], hostname: string): BlockedSite[] {
  return sites.filter((site) => site.hostname !== hostname);
}
