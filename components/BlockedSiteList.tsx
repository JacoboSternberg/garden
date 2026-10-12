import type { BlockedSite } from '@/lib/blocklist';

interface BlockedSiteListProps {
  sites: readonly BlockedSite[];
  onRemove: (hostname: string) => void;
}

export function BlockedSiteList({ sites, onRemove }: BlockedSiteListProps) {
  if (sites.length === 0) {
    return <p className="empty">No sites set aside yet.</p>;
  }

  return (
    <ul className="site-list">
      {sites.map((site) => (
        <li key={site.hostname}>
          <span>{site.hostname}</span>
          <button
            type="button"
            aria-label={`Remove ${site.hostname}`}
            onClick={() => {
              onRemove(site.hostname);
            }}
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}
