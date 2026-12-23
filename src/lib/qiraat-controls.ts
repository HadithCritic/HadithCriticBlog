/* The Atlas filter's controls (AtlasFilter.astro) as one state: the query, kept
   in the address so a view can be shared, and reported to the page each time it
   changes. Not every page has every control. */
import { centerOf, changeQuery, EVERYTHING, isFiltered, readQuery, writeQuery, type Query } from './qiraat';

export interface Controls {
  query: () => Query;
  set: (next: Partial<Query>) => void;
}

const CHOICES = ['type', 'rasm', 'tier', 'from', 'rule'] as const;
/* Below this width the bar has room for the place alone. The same width is in project-qiraat.css. */
const NARROW = '(max-width: 1099px)';

/** Moves the view and the reader into the panel where the bar has no room for them. */
function fitBar(form: HTMLFormElement, main: HTMLElement, more: HTMLDetailsElement, panel: HTMLElement, onMove: () => void): void {
  const narrow = window.matchMedia(NARROW);
  const place = (): void => {
    if (narrow.matches) panel.insertBefore(main, panel.firstChild);
    else form.insertBefore(main, more);
    onMove();
  };
  narrow.addEventListener('change', place);
  place();
  document.addEventListener('click', (event) => {
    if (more.open && event.target instanceof Node && !more.contains(event.target)) more.open = false;
  });
  more.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !more.open) return;
    more.open = false;
    more.querySelector('summary')?.focus();
  });
}

export function initControls(root: HTMLElement, onChange: (query: Query) => void): Controls | null {
  const form = root.querySelector<HTMLFormElement>('[data-qa-filter]');
  const reader = form?.querySelector('[data-qa-reader]') as HTMLSelectElement | null;
  const alone = form?.querySelector<HTMLInputElement>('[data-qa-alone]');
  const main = form?.querySelector<HTMLElement>('[data-qa-main]');
  const more = form?.querySelector<HTMLDetailsElement>('[data-qa-more-filters]');
  const panel = form?.querySelector<HTMLElement>('[data-qa-panel]');
  const badge = form?.querySelector<HTMLElement>('[data-qa-count]');
  if (!form || !reader || !alone || !main || !more || !panel || !badge) return null;

  const choices = CHOICES.flatMap((key) => {
    const select = form.querySelector(`[data-qa-${key}]`) as HTMLSelectElement | null;
    return select ? [{ key, select }] : [];
  });
  const views = [...form.querySelectorAll<HTMLButtonElement>('[data-qa-view]')];
  const resets = [...root.querySelectorAll<HTMLButtonElement>('[data-qa-reset]')];
  let query = readQuery(new URLSearchParams(location.search));

  const show = (): void => {
    reader.value = query.who || query.region;
    for (const { key, select } of choices) {
      select.value = query[key];
      select.disabled = query.view === 'rules' && (key === 'type' || key === 'rasm');
    }
    alone.checked = query.alone;
    for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.qaView === query.view));
    const active = choices.filter(({ key }) => query[key] !== EVERYTHING[key]).length
      + Number(query.alone) + Number(panel.contains(main) && Boolean(reader.value));
    badge.textContent = String(active);
    badge.hidden = active === 0;
    for (const button of resets) button.hidden = !isFiltered(query) && query.from === EVERYTHING.from;
  };

  const set = (next: Partial<Query>): void => {
    query = changeQuery(query, next);
    const url = new URL(location.href);
    url.search = writeQuery(url.searchParams, query).toString();
    history.replaceState(history.state, '', url);
    show();
    onChange(query);
  };

  /* A center and a reader are one menu: a center's id is never a reader's. */
  reader.addEventListener('change', () => {
    const isReader = centerOf(reader.value) !== '';
    set({ region: isReader ? '' : (reader.value as Query['region']), who: isReader ? reader.value : '' });
  });
  for (const { key, select } of choices) select.addEventListener('change', () => set({ [key]: select.value }));
  alone.addEventListener('change', () => set({ alone: alone.checked }));
  for (const button of views) button.addEventListener('click', () => set({ view: (button.dataset.qaView ?? '') as Query['view'] }));
  for (const button of resets) button.addEventListener('click', () => set({ ...EVERYTHING, view: query.view }));
  form.addEventListener('submit', (event) => event.preventDefault());

  form.hidden = false;
  if (form.classList.contains('qa-filter--bar')) fitBar(form, main, more, panel, show);
  show();
  return { query: () => query, set };
}
