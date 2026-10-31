// Shared block-list logic. Framework-free on purpose: imported by the background
// script, content scripts and the React pages alike. Do not import React here.
import type { Browser } from 'wxt/browser';
import { isWithinTimeRange, nextTimeRangeEdge } from './time';
import type { TimeRange } from './time';

export interface BlockedSite {
  /** Normalized hostname without a leading "www.", e.g. "youtube.com". */
  hostname: string;
  /** When the site was added, in epoch milliseconds. */
  addedAt: number;
  /** Whether the site is resting (blocked). Switching it off keeps it on the list, open for now. */
  enabled: boolean;
  /** The hours it rests each day, in the user's local time. Without one, it rests all day. */
  schedule?: TimeRange;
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

/**
 * True when the site is resting at `now`: it is switched on, and either has no
 * schedule or is inside its hours in the user's local time.
 */
export function isResting(site: BlockedSite, now: number = Date.now()): boolean {
  if (!site.enabled) return false;
  return site.schedule === undefined || isWithinTimeRange(site.schedule, now);
}

/**
 * When the next site starts or stops resting because of its schedule, in epoch
 * milliseconds, or null if none will. The redirect rules have no notion of
 * time, so they need rebuilding at that moment.
 */
export function nextRestChange(
  sites: readonly BlockedSite[],
  now: number = Date.now(),
): number | null {
  const edges = sites.flatMap((site) => {
    if (!site.enabled || site.schedule === undefined) return [];
    const edge = nextTimeRangeEdge(site.schedule, now);
    return edge === null ? [] : [edge];
  });
  return edges.length > 0 ? Math.min(...edges) : null;
}

/** The longest the redirect rules wait for a rebuild while any schedule is in play. */
const MAX_RULE_REBUILD_WAIT = 60 * 60 * 1000;

/**
 * When to rebuild the redirect rules next, in epoch milliseconds, or null if
 * they can't go stale. That is the next change, or within the hour if sooner:
 * a change is worked out ahead of time on today's clock, so if the user travels
 * or the clock is set, the rules are only ever an hour behind.
 */
export function nextRuleRebuild(
  sites: readonly BlockedSite[],
  now: number = Date.now(),
): number | null {
  const change = nextRestChange(sites, now);
  return change === null ? null : Math.min(change, now + MAX_RULE_REBUILD_WAIT);
}

/** True when the URL's host is a site resting at `now`, or one of its subdomains. */
export function isBlocked(
  url: string,
  sites: readonly BlockedSite[],
  now: number = Date.now(),
): boolean {
  const hostname = normalizeHostname(url);
  if (hostname === null) return false;

  return sites.some(
    (site) =>
      isResting(site, now) &&
      (hostname === site.hostname || hostname.endsWith(`.${site.hostname}`)),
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

/** Returns a new list with the given site resting during `schedule`, or all day without one. */
export function setSiteSchedule(
  sites: readonly BlockedSite[],
  hostname: string,
  schedule: TimeRange | undefined,
): BlockedSite[] {
  return sites.map((site) => (site.hostname === hostname ? { ...site, schedule } : site));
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
 * One declarativeNetRequest rule per site resting at `now`; a site switched off
 * or outside its hours gets none. Each rule redirects top-level navigations to
 * the site (and its subdomains, which `requestDomains` covers) to the blocked
 * page, before the request is sent.
 */
export function toRedirectRules(
  sites: readonly BlockedSite[],
  now: number = Date.now(),
): RedirectRule[] {
  return sites
    .filter((site) => isResting(site, now))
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
