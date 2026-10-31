import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { currentTabSite, siteFromUrl } from './currentTab';

beforeEach(() => {
  fakeBrowser.reset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('siteFromUrl', () => {
  it('gives the hostname of a website, as the add form would store it', () => {
    expect(siteFromUrl('https://www.News.site/today?page=2')).toBe('news.site');
    expect(siteFromUrl('http://news.site')).toBe('news.site');
  });

  it.each([
    'chrome://newtab/',
    'chrome://settings/',
    'about:blank',
    'about:newtab',
    'chrome-extension://abcdef/blocked.html?site=news.site',
    'moz-extension://abcdef/popup.html',
    'file:///Users/me/notes.html',
    '',
  ])('gives nothing for %j', (url) => {
    expect(siteFromUrl(url)).toBeNull();
  });

  it('gives nothing when the URL is unknown', () => {
    expect(siteFromUrl(undefined)).toBeNull();
  });

  it('gives nothing for an address the add form would turn away', () => {
    expect(siteFromUrl('http://localhost:3000/')).toBeNull();
  });
});

describe('currentTabSite', () => {
  // The fake browser has no current window until one is made.
  beforeEach(async () => {
    await fakeBrowser.windows.create({ focused: true });
  });

  it('reads the active tab of the current window', async () => {
    await fakeBrowser.tabs.create({ url: 'https://other.site/', active: false });
    await fakeBrowser.tabs.create({ url: 'https://news.site/today', active: true });
    await expect(currentTabSite()).resolves.toBe('news.site');
  });

  it('gives nothing when the active tab is not a website', async () => {
    await fakeBrowser.tabs.create({ url: 'chrome://newtab/', active: true });
    await expect(currentTabSite()).resolves.toBeNull();
  });

  it('gives nothing when the tab cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(fakeBrowser.tabs, 'query').mockImplementation(() =>
      Promise.reject(new Error('No tabs for you')),
    );
    await expect(currentTabSite()).resolves.toBeNull();
    expect(error).toHaveBeenCalledOnce();
  });
});
