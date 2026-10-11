import { normalizeHostname } from '@/lib/blocklist';

// The background script will redirect here as blocked.html?site=<url or hostname>.
const site = normalizeHostname(new URLSearchParams(window.location.search).get('site') ?? '');

export function App() {
  return (
    <main>
      <p className="eyebrow">Garden</p>
      <h1>{site ? `${site} is resting for now` : 'This site is resting for now'}</h1>
      <p>Take a breath. The rest of the garden is still open to you.</p>
    </main>
  );
}
