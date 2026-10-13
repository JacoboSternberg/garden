import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  // React is used only by the extension's own pages (popup, blocked).
  // Background and content scripts stay framework-free; see eslint.config.js.
  modules: ['@wxt-dev/module-react'],
  // WXT auto-imports the exports of files directly in components/,
  // composables/, hooks/ and utils/. Components live in their own folders, so
  // they're imported explicitly. Stories are for Storybook only: if a story file
  // ever sits in a scanned folder, its exports would become globals, and stories
  // sharing a name (e.g. `Empty`) would collide.
  // WXT adds these dirs to its defaults rather than replacing them.
  imports: { dirs: ['!**/*.stories.tsx'] },
  manifest: ({ browser }) => ({
    name: 'Garden',
    description: 'A calm space for the sites you choose to step away from.',
    // Keep permissions minimal; add them only as features need them.
    // storage: the block list (lib/storage.ts).
    // declarativeNetRequest: redirect blocked sites (entrypoints/background.ts).
    permissions: ['storage', 'declarativeNetRequest'],
    // Redirect rules need host access to the sites they redirect; users choose
    // which sites, so this can't be narrowed ahead of time.
    host_permissions: ['<all_urls>'],
    // The browser only redirects to extension pages that are web accessible.
    web_accessible_resources: [{ resources: ['blocked.html'], matches: ['<all_urls>'] }],
    // Firefox-only keys; Chrome flags unknown manifest keys, so they're left out there.
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          // Permanent once the add-on is listed on AMO; never change it.
          id: '{a62eda01-6f90-4bd0-9712-87844cf1e03e}',
          // Garden sends nothing anywhere; the block list stays in local storage.
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
