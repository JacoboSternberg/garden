// Shared block-list logic. Framework-free on purpose: imported by the background
// script, content scripts and the React pages alike. Do not import React here.
import type { Browser } from 'wxt/browser';

export interface BlockedSite {
  /** Normalized hostname without a leading "www.", e.g. "youtube.com". */
  hostname: string;
  /** When the site was added, in epoch milliseconds. */
  addedAt: number;
  /** Whether the site is resting (blocked). Switching it off keeps it on the list, open for now. */
  enabled: boolean;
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

/** True when the URL's host is a resting site or one of its subdomains. */
export function isBlocked(url: string, sites: readonly BlockedSite[]): boolean {
  const hostname = normalizeHostname(url);
  if (hostname === null) return false;

  return sites.some(
    (site) =>
      site.enabled && (hostname === site.hostname || hostname.endsWith(`.${site.hostname}`)),
  );
}

export type AddSiteResult =
  | { ok: true; site: BlockedSite; sites: BlockedSite[] }
  | { ok: false; reason: 'invalid' | 'duplicate'; hostname: string | null };

/**
 * Returns a new list with the site from `input` first, so the newest site is
 * the one in view at the top of the popup's list.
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

  const site: BlockedSite = { hostname, addedAt: now, enabled: true };
  return { ok: true, site, sites: [site, ...sites] };
}

/** Returns a new list without the given hostname. */
export function removeSite(sites: readonly BlockedSite[], hostname: string): BlockedSite[] {
  return sites.filter((site) => site.hostname !== hostname);
}

/**
 * Returns a new list with a removed site put back at `index` (or last, when
 * the list has grown shorter), as it was. Undoes `removeSite`. A hostname
 * that is back on the list already is left as it is.
 */
export function restoreSite(
  sites: readonly BlockedSite[],
  site: BlockedSite,
  index: number,
): BlockedSite[] {
  if (sites.some((other) => other.hostname === site.hostname)) return [...sites];
  return sites.toSpliced(index, 0, site);
}

/** Returns a new list with the given site resting (`true`) or open (`false`). */
export function setSiteEnabled(
  sites: readonly BlockedSite[],
  hostname: string,
  enabled: boolean,
): BlockedSite[] {
  return sites.map((site) => (site.hostname === hostname ? { ...site, enabled } : site));
}

/** Extension page that blocked sites redirect to; see entrypoints/blocked/. */
export const BLOCKED_PAGE_PATH = '/blocked.html';

type RedirectRule = Browser.declarativeNetRequest.Rule;

// The typings model these as enums, but the enum objects aren't exposed at runtime
// in every browser (Firefox lacks them), so the rules use the plain string values.
/* eslint-disable @typescript-eslint/no-unsafe-enum-assignment -- see above */
const MAIN_FRAME = 'main_frame' as Browser.declarativeNetRequest.ResourceType;
const REDIRECT = 'redirect' as Browser.declarativeNetRequest.RuleActionType;
/* eslint-enable @typescript-eslint/no-unsafe-enum-assignment */

/**
 * One declarativeNetRequest rule per resting site; a site switched off gets
 * none. Each rule redirects top-level navigations to the site (and its
 * subdomains, which `requestDomains` covers) to the blocked page, before the
 * request is sent.
 */
export function toRedirectRules(sites: readonly BlockedSite[]): RedirectRule[] {
  return sites
    .filter((site) => site.enabled)
    .map((site, index) => ({
      id: index + 1,
      condition: {
        requestDomains: [site.hostname],
        resourceTypes: [MAIN_FRAME],
      },
      action: {
        type: REDIRECT,
        redirect: {
          extensionPath: `${BLOCKED_PAGE_PATH}?site=${encodeURIComponent(site.hostname)}`,
        },
      },
    }));
}
