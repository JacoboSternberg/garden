import type { BlockedSite } from '@/lib/blocklist';

export interface GardenState {
  title: string;
  line: string;
}

const countWords = [
  'No',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
];

/** What the state card says: planted but empty, resting, or awake with every site switched off. */
export function gardenState(sites: readonly BlockedSite[]): GardenState {
  if (sites.length === 0) {
    return { title: 'Plant your garden', line: 'Add some sites to get started.' };
  }
  const resting = sites.filter((site) => site.enabled).length;
  if (resting === 0) {
    return { title: 'Your garden is awake', line: 'Every site is open for now.' };
  }
  const count = countWords[resting] ?? String(resting);
  return {
    title: 'Your garden is resting',
    line: `${resting === 1 ? 'One site is' : `${count} sites are`} set aside for now.`,
  };
}
