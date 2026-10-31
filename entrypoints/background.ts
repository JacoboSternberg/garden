import { nextRuleRebuild, toRedirectRules } from '@/lib/blocklist';
import type { BlockedSite } from '@/lib/blocklist';
import { blockedSites } from '@/lib/storage';

const REBUILD_ALARM = 'rebuild-rules';

// Keep this file framework-free: no React or components/ imports.
export default defineBackground(() => {
  // The browser does the intercepting: each blocked site is a declarativeNetRequest
  // rule that redirects to the blocked page before the request is sent, even while
  // this script is asleep. This script only keeps those rules in step with storage
  // and, since the rules have no notion of time, with the sites' schedules.

  // Chained so a quick add-then-remove applies in order.
  let pending = Promise.resolve();
  function sync(sites: readonly BlockedSite[]) {
    pending = pending
      .then(() => applySites(sites))
      .catch((error: unknown) => {
        console.error('Garden: could not update the block rules', error);
      });
  }

  function syncFromStorage() {
    blockedSites.getValue().then(sync, (error: unknown) => {
      console.error('Garden: could not read the block list', error);
    });
  }

  // Dynamic rules persist across restarts; reconciling on start repairs any drift.
  syncFromStorage();
  blockedSites.watch(sync);

  // These listeners are what wake this script. Listening for startup matters as
  // well as the alarm: a schedule's edge may have passed while the browser was
  // closed, and a browser restart can clear alarms.
  browser.runtime.onStartup.addListener(syncFromStorage);
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === REBUILD_ALARM) syncFromStorage();
  });
});

async function applySites(sites: readonly BlockedSite[]) {
  const now = Date.now();
  // The alarm goes first, so a failed rebuild still gets another try.
  const when = nextRuleRebuild(sites, now);
  if (when === null) await browser.alarms.clear(REBUILD_ALARM);
  else await browser.alarms.create(REBUILD_ALARM, { when });
  await replaceRules(sites, now);
}

async function replaceRules(sites: readonly BlockedSite[], now: number) {
  const existing = await browser.declarativeNetRequest.getDynamicRules();
  // One atomic update, so there's no moment with no rules in place.
  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((rule) => rule.id),
    addRules: toRedirectRules(sites, now),
  });
}
