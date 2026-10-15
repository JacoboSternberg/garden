import { Box } from '@/components/Box';
import { Button } from '@/components/Button';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import type { BlockedSite } from '@/lib/blocklist';

interface BlockedSiteListProps {
  sites: readonly BlockedSite[];
  onRemove: (hostname: string) => void;
}

export function BlockedSiteList({ sites, onRemove }: BlockedSiteListProps) {
  if (sites.length === 0) {
    return (
      <Text variant="body" className="empty">
        No sites set aside yet.
      </Text>
    );
  }

  return (
    <Stack as="ul" gap="$1" p="$0" m="$0" style={{ listStyle: 'none' }}>
      {sites.map((site) => (
        <Box
          as="li"
          key={site.hostname}
          align="center"
          justify="space-between"
          style={{ gap: '0.75rem' }}
        >
          <Text variant="body">{site.hostname}</Text>
          <Button
            variant="quiet"
            size="compact"
            aria-label={`Remove ${site.hostname}`}
            onClick={() => {
              onRemove(site.hostname);
            }}
          >
            Remove
          </Button>
        </Box>
      ))}
    </Stack>
  );
}
