import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  // React is used only by the extension's own pages (popup, blocked).
  // Background and content scripts stay framework-free; see eslint.config.js.
  modules: ['@wxt-dev/module-react'],
  manifest: {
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
  },
});
