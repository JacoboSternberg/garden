import { toRedirectRules } from '@/lib/blocklist';
import type { BlockedSite } from '@/lib/blocklist';
import { blockedSites } from '@/lib/storage';

// Keep this file framework-free: no React or components/ imports.
export default defineBackground(() => {
  // The browser does the intercepting: each blocked site is a declarativeNetRequest
  // rule that redirects to the blocked page before the request is sent, even while
  // this script is asleep. This script only keeps those rules in step with storage.

  // Chained so a quick add-then-remove applies in order.
  let pending = Promise.resolve();
  function sync(sites: readonly BlockedSite[]) {
    pending = pending
      .then(() => replaceRules(sites))
      .catch((error: unknown) => {
        console.error('Garden: could not update the block rules', error);
      });
  }

  // Dynamic rules persist across restarts; reconciling on start repairs any drift.
  blockedSites.getValue().then(sync, (error: unknown) => {
    console.error('Garden: could not read the block list', error);
  });
  blockedSites.watch(sync);
});

async function replaceRules(sites: readonly BlockedSite[]) {
  const existing = await browser.declarativeNetRequest.getDynamicRules();
  // One atomic update, so there's no moment with no rules in place.
  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((rule) => rule.id),
    addRules: toRedirectRules(sites),
  });
}
