/* The Atlas filter's controls (AtlasFilter.astro) as one state: the query, kept
   in the address so a view can be shared, and reported to the page each time it
   changes. Choosing a center narrows the reader list to it. */
import { centerOf, EVERYTHING, isFiltered, readQuery, writeQuery, type Query } from './qiraat';

export interface Controls {
  query: () => Query;
  set: (next: Partial<Query>) => void;
}

export function initControls(root: HTMLElement, onChange: (query: Query) => void): Controls | null {
  const form = root.querySelector<HTMLFormElement>('[data-qa-filter]');
  const reader = form?.querySelector('[data-qa-reader]') as HTMLSelectElement | null;
  const tier = form?.querySelector('[data-qa-tier]') as HTMLSelectElement | null;
  const from = form?.querySelector('[data-qa-from]') as HTMLSelectElement | null;
  const alone = form?.querySelector<HTMLInputElement>('[data-qa-alone]');
  if (!form || !reader || !tier || !from || !alone) return null;

  const regions = [...form.querySelectorAll<HTMLButtonElement>('[data-qa-region]')];
  const groups = [...reader.querySelectorAll<HTMLOptGroupElement>('[data-qa-group]')];
  const resets = [...root.querySelectorAll<HTMLButtonElement>('[data-qa-reset]')];
  let query = readQuery(new URLSearchParams(location.search));

  const show = (): void => {
    for (const button of regions) button.setAttribute('aria-pressed', String(button.dataset.qaRegion === query.region));
    /* Options are taken out rather than hidden: Safari shows hidden ones. */
    reader.replaceChildren(reader.options[0], ...groups.filter((group) => !query.region || group.dataset.qaGroup === query.region));
    reader.value = query.who;
    tier.value = query.tier;
    from.value = query.from;
    alone.checked = query.alone;
    for (const button of resets) button.hidden = !isFiltered(query) && query.from === EVERYTHING.from;
  };

  const set = (next: Partial<Query>): void => {
    const merged = { ...query, ...next };
    const outside = merged.who && merged.region && centerOf(merged.who) !== merged.region;
    query = outside ? { ...merged, who: '' } : merged;
    const url = new URL(location.href);
    url.search = writeQuery(url.searchParams, query).toString();
    history.replaceState(history.state, '', url);
    show();
    onChange(query);
  };

  for (const button of regions) button.addEventListener('click', () => set({ region: (button.dataset.qaRegion ?? '') as Query['region'] }));
  reader.addEventListener('change', () => set({ who: reader.value }));
  tier.addEventListener('change', () => set({ tier: tier.value as Query['tier'] }));
  from.addEventListener('change', () => set({ from: from.value }));
  alone.addEventListener('change', () => set({ alone: alone.checked }));
  form.addEventListener('submit', (event) => event.preventDefault());
  for (const button of resets) button.addEventListener('click', () => set(EVERYTHING));

  form.hidden = false;
  show();
  return { query: () => query, set };
}
