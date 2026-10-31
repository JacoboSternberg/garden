import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';

// TODO: this is a plain placeholder; the real garden screen comes with the Basil milestone.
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
      <Text variant="display">Resting for now</Text>
      <Text variant="body-lg" style={{ color: 'var(--text-secondary)' }}>
        Take a breath. The rest of the garden is still open to you.
      </Text>
    </Stack>
  );
}
