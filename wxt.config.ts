import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifest: {
    name: 'Garden',
    description: 'A calm space for the sites you choose to step away from.',
    // Permissions are added as features need them (e.g. `storage` for the block list).
    permissions: [],
  },
});
