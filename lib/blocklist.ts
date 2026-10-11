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
