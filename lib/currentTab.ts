// The tab the popup was opened over. Framework-free; see lib/blocklist.ts.
import { addSite } from './blocklist';

/**
 * The site a tab's URL could be set aside as, or null when there is none to
 * offer: anything but http and https (new tab and browser pages, other
 * extensions, local files, Garden's own pages), and addresses the add form
 * would turn away, such as http://localhost:3000.
 */
export function siteFromUrl(url: string | undefined): string | null {
  if (url === undefined || !/^https?:\/\//i.test(url)) return null;
  const result = addSite([], url);
  return result.ok ? result.site.hostname : null;
}

/**
 * The site of the active tab, read when the popup opens. Host access to the
 * tab's address is what makes its URL readable; without it the URL is undefined.
 * A failed read counts as no site, since the popup works without one.
 */
export async function currentTabSite(): Promise<string | null> {
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    return siteFromUrl(tab?.url);
  } catch (error: unknown) {
    console.error('Garden: could not read the current tab', error);
    return null;
  }
}
