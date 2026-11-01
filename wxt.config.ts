import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  // React is used only by the extension's own pages (popup, blocked).
  // Background and content scripts stay framework-free; see biome.jsonc.
  modules: ['@wxt-dev/module-react'],
  // WXT auto-imports the exports of files directly in components/,
  // composables/, hooks/ and utils/. Components live in folders below it, so
  // they're imported explicitly. Stories are for Storybook only: if a story file
  // ever sits in a scanned folder, its exports would become globals, and stories
  // sharing a name (e.g. `Empty`) would collide.
  // WXT adds these dirs to its defaults rather than replacing them.
  imports: { dirs: ['!**/*.stories.tsx'] },
  manifest: ({ browser, manifestVersion }) => ({
    name: 'Garden',
    description: 'A calm space for the sites you choose to step away from.',
    // Keep permissions minimal; add them only as features need them.
    // storage: the block list (lib/storage.ts).
    // declarativeNetRequestWithHostAccess: redirect blocked sites
    // (entrypoints/background.ts). Redirects need host access under either
    // declarativeNetRequest permission, and this one adds no install warning.
    // alarms: rebuild those rules when a site's schedule starts or ends.
    permissions: ['storage', 'declarativeNetRequestWithHostAccess', 'alarms'],
    // Redirect rules need host access to the sites they redirect; users choose
    // which sites, so this can't be narrowed ahead of time. It also lets the
    // empty popup read the current tab's address to offer it (lib/currentTab.ts).
    host_permissions: ['<all_urls>'],
    // The browser only redirects to extension pages that are web accessible.
    web_accessible_resources: [{ resources: ['blocked.html'], matches: ['<all_urls>'] }],
    // Icons: WXT writes `icons` from public/icon/<size>.png, the slate night
    // logo. See assets/logo/README.md.
    // Chrome-only. 133 is the first version with all of Garden's styles working
    // without a fallback; text-box was the last to arrive.
    ...(browser === 'chrome' && { minimum_chrome_version: '133' }),
    // Firefox-only keys; Chrome flags unknown manifest keys, so they're left out there.
    ...(browser === 'firefox' && {
      // Firefox swaps the toolbar icon to suit the browser theme: its `light`
      // key is the icon shown on dark themes, `dark` the one on light themes.
      // WXT merges this into the popup's action, which MV2 calls browser_action.
      [manifestVersion === 2 ? 'browser_action' : 'action']: {
        theme_icons: [16, 32].map((size) => ({
          light: `icon/${size}.png`,
          dark: `icon/light/${size}.png`,
          size,
        })),
      },
      browser_specific_settings: {
        gecko: {
          // Permanent once the add-on is listed on AMO; never change it.
          id: '{a62eda01-6f90-4bd0-9712-87844cf1e03e}',
          // The ESR release current at launch, which has everything Garden uses.
          // With no gecko_android key, Garden is desktop-only.
          strict_min_version: '153.0',
          // Garden sends nothing anywhere; the block list stays in local storage.
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
