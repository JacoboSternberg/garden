import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import { normalizeHostname } from '@/lib/blocklist';

// Blocked sites redirect here as blocked.html?site=<hostname>; see toRedirectRules.
// TODO: this is a plain placeholder; the real garden screen comes with the Basil milestone.
const site = normalizeHostname(new URLSearchParams(window.location.search).get('site') ?? '');

export function App() {
  return (
    <Stack
      as="main"
      gap="$4"
      p="$8"
      align="center"
      style={{ maxWidth: '36rem', textAlign: 'center' }}
    >
      <Text variant="overline">Garden</Text>
      <Text variant="display">
        {site ? `${site} is resting for now` : 'This site is resting for now'}
      </Text>
      <Text variant="body-lg" style={{ color: 'var(--text-secondary)' }}>
        Take a breath. The rest of the garden is still open to you.
      </Text>
    </Stack>
  );
}
