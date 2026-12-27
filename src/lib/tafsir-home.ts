/* The Tafsir front page's contents: one tab per commentary and a filter for
   the list on show. Without script the controls stay hidden and every list is
   printed in full, one after another. A link to #contents-<id> opens that
   commentary's tab. */

import { asWork, coverageNote, readerHref, wholeNumber } from './tafsir-address';

const HASH_PREFIX = '#contents-';

const fold = (s: string): string =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase().replace(/[ʿ‘’ʼʾ'`]/g, '').replace(/[\s-]/g, '');

export function initContents(): void {
  const root = document.querySelector<HTMLElement>('[data-contents]');
  if (!root) return;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-contents-tab]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-contents-panel]')];
  const controls = root.querySelector<HTMLElement>('[data-contents-controls]');
  const search = root.querySelector<HTMLInputElement>('[data-contents-search]');
  if (!tabs.length || !panels.length || !controls) return;

  let active = tabs[0].dataset.contentsTab ?? '';

  const filter = (): void => {
    const query = fold(search?.value.trim() ?? '');
    const panel = panels.find((p) => p.dataset.contentsPanel === active);
    if (!panel) return;
    const items = [...panel.querySelectorAll<HTMLElement>('[data-contents-item]')];
    let shown = 0;
    items.forEach((item) => {
      const match = !query || fold(item.dataset.search ?? '').includes(query);
      item.hidden = !match;
      if (match) shown++;
    });
    panel.querySelectorAll<HTMLElement>('[data-contents-group]').forEach((group) => {
      group.hidden = !group.querySelector('[data-contents-item]:not([hidden])');
    });
    const count = panel.querySelector<HTMLElement>('[data-contents-count]');
    if (count) count.textContent = query ? `${shown} of ${items.length} shown` : (count.dataset.total ?? '');
    const empty = panel.querySelector<HTMLElement>('[data-contents-empty]');
    if (empty) empty.hidden = shown > 0;
  };

  const select = (id: string): void => {
    if (!tabs.some((tab) => tab.dataset.contentsTab === id)) return;
    active = id;
    tabs.forEach((tab) => {
      const on = tab.dataset.contentsTab === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach((panel) => (panel.hidden = panel.dataset.contentsPanel !== id));
    filter();
  };

  /* The list a link points to may be hidden when it is followed, so the page is moved to it here. */
  const fromHash = (): void => {
    if (!location.hash.startsWith(HASH_PREFIX)) return;
    select(location.hash.slice(HASH_PREFIX.length));
    panels.find((panel) => panel.id === location.hash.slice(1))?.scrollIntoView();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab.dataset.contentsTab ?? ''));
    tab.addEventListener('keydown', (event) => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = tabs[(index + step + tabs.length) % tabs.length];
      select(next.dataset.contentsTab ?? '');
      next.focus();
    });
  });
  search?.addEventListener('input', filter);
  window.addEventListener('hashchange', fromHash);

  controls.hidden = false;
  root.dataset.ready = 'true';
  select(active);
  fromHash();
}

interface LastPlace { href: string; label: string; work: string }

function lastPlace(): LastPlace | null {
  try {
    const place = JSON.parse(localStorage.getItem('hc-tafsir-last') ?? 'null') as Partial<LastPlace> | null;
    const { href, label, work } = place ?? {};
    if (typeof href !== 'string' || typeof label !== 'string' || typeof work !== 'string') return null;
    return /^\/projects\/tafsir\/[a-z]+\/[\w/]*$/.test(href) ? { href, label, work } : null;
  } catch {
    return null; /* Storage can be disabled, or hold something else. */
  }
}

/** "Continue" on the library page, and on a book's title page where the last place is in that book. */
export function initResume(): void {
  const link = document.querySelector<HTMLAnchorElement>('[data-tx-resume]');
  const place = lastPlace();
  if (!link || !place) return;
  const book = link.closest<HTMLElement>('[data-hx-book]')?.dataset.hxBook;
  if (book && book !== place.work) return;
  link.href = place.href;
  link.textContent = `Continue: ${place.label}`;
  link.hidden = false;
}

/** The form that opens an ayah in a commentary. */
export function initOpenAyah(): void {
  const form = document.querySelector<HTMLFormElement>('[data-open-ayah]');
  const [surah, work] = [...(form?.querySelectorAll('select') ?? [])];
  const ayah = form?.querySelector<HTMLInputElement>('input');
  const error = form?.querySelector<HTMLElement>('[data-open-error]');
  if (!form || !work || !surah || !ayah || !error) return;
  const check = (): string => {
    const { verses, lacks = '' } = surah.selectedOptions[0].dataset;
    const name = (surah.selectedOptions[0].textContent ?? '').replace(/^\d+\.\s*/, '');
    const number = wholeNumber(ayah.value.trim());
    if (lacks.split(' ').includes(work.value)) return `${work.selectedOptions[0].textContent} has nothing on ${name}.`;
    return number && number <= Number(verses) ? '' : `${name} has ${verses} ayahs.`;
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    error.textContent = check();
    const [to, n] = [asWork(work.value), wholeNumber(surah.value)];
    if (!error.textContent && to && n) location.assign(readerHref(to, n, wholeNumber(ayah.value.trim())));
    else ayah.focus();
  });
  form.addEventListener('input', () => { error.textContent = ''; });
}

/** The surah chosen in the form, marked across the four strips under it. A click on a strip chooses a surah. */
export function initCoverage(): void {
  const map = document.querySelector<HTMLElement>('[data-weave]');
  const note = document.querySelector<HTMLElement>('[data-weave-note]');
  const form = document.querySelector<HTMLFormElement>('[data-open-ayah]');
  const [surah, work] = [...(form?.querySelectorAll('select') ?? [])];
  if (!map || !note || !surah || !work) return;
  const works = [...work.options].map((option) => ({ id: option.value, name: option.text }));
  const show = (): void => {
    const option = surah.selectedOptions[0];
    const lacks = (option.dataset.lacks ?? '').split(' ');
    const has = works.filter(({ id }) => !lacks.includes(id)).map(({ name }) => name);
    map.style.setProperty('--at', String(surah.selectedIndex / surah.length));
    note.textContent = coverageNote(option.text.replace(/^\d+\.\s*/, ''), Number(option.dataset.verses), has, works.length);
  };
  map.querySelectorAll('svg').forEach((strip) => {
    strip.addEventListener('click', (event) => {
      const { left, width } = strip.getBoundingClientRect();
      const at = Math.floor(((event.clientX - left) / width) * surah.length);
      surah.selectedIndex = Math.min(surah.length - 1, Math.max(0, at));
      surah.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  surah.addEventListener('input', show);
  map.dataset.ready = 'true';
  show();
}
