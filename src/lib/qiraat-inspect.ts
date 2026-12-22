/* The search on the Atlas front page: the filter of the surah pages, over the
   whole Qur'an, with a field for a surah or a verse. It draws where the
   matching words fall across the 114 surahs and lists them, a page at a time.
   The readings come from /projects/qiraat/data/readings.json. */
import { centerOf, describeMatches, holdersOf, isFiltered, MARKS, matchWord, pickedSlots, readPlace, unbroken, writeQuery, type Mark, type Place, type Query } from './qiraat';
import { initControls } from './qiraat-controls';
import type { TierId } from '../data/quran/qiraat-readers';

/** Surah, verse, word within the verse's list, printed form, whether it has a note, and the forms. */
export type IndexedWord = [number, number, number, number, 0 | 1, IndexedForm[]];
/** Form, letters, witnesses, tier, then any readers it is reported from otherwise. */
export type IndexedForm = [string, string, string, TierId, ...string[]];

interface Word {
  surah: number;
  verse: number;
  place: number;
  printed: number;
  note?: string;
  readings: Array<{ form: string; latin: string; who: string; tier: TierId; outside: string[] }>;
}

const PAGE = 12;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

const arabic = (className: string, text: string): HTMLElement => {
  const node = el('span', className, text);
  node.lang = 'ar';
  node.dir = 'rtl';
  return node;
};

function strip(who: string, picked: number[]): HTMLElement {
  const node = el('span', 'qa-strip');
  node.setAttribute('aria-hidden', 'true');
  node.replaceChildren(...[...who].map((mark, slot) => {
    const cell = el('i', mark === '.' ? '' : MARKS[mark as Exclude<Mark, '.'>].cell);
    if (picked.length && !picked.includes(slot)) cell.classList.add('is-faint');
    return cell;
  }));
  return node;
}

function holders(reading: Word['readings'][number]): HTMLElement {
  const node = el('p', 'qa-form__who');
  const list = el('span', 'qa-who');
  list.replaceChildren(...holdersOf(reading).flatMap((group) => {
    const line = el('span', 'qa-who__group');
    const center = el('b', '', group.name);
    center.dataset.center = group.center;
    line.replaceChildren(center, '\u00a0', ...group.holders.flatMap((holder, i) => [
      i ? ', ' : '',
      unbroken(holder.name),
      ...(holder.aside ? [el('small', '', ` (${holder.aside})`)] : []),
    ]));
    return [line, ' '];
  }));
  node.replaceChildren(list);
  return node;
}

export function initInspect(root: ParentNode): void {
  const section = root.querySelector<HTMLElement>('[data-qa-inspect]');
  if (!section || section.dataset.ready) return;
  section.dataset.ready = '1';
  const find = <T extends HTMLElement>(name: string): T | null => section.querySelector<T>(`[data-qa-${name}]`);
  const list = find<HTMLOListElement>('results');
  const status = find('status');
  const more = find<HTMLButtonElement>('more');
  const empty = find('empty');
  const field = find<HTMLInputElement>('place');
  const spread = find('spread');
  const source = section.dataset.src;
  if (!list || !status || !more || !field || !source) return;

  const bars = [...section.querySelectorAll<HTMLElement>('[data-qa-bar]')];
  const names = bars.map((bar) => ({ n: Number(bar.dataset.qaBar), latin: bar.dataset.name ?? '' }));
  const nameOf = new Map(names.map(({ n, latin }) => [n, latin]));
  let words: Word[] = [];
  let found: Array<{ word: Word; hits: number[] }> = [];
  let shown = 0;
  let loading: Promise<void> | null = null;

  const row = ({ word, hits }: (typeof found)[number], query: Query): HTMLElement => {
    const picked = pickedSlots(query);
    const item = el('li', 'qa-result');
    const link = el('a', 'qa-result__ref');
    const search = writeQuery(new URLSearchParams(), query).toString();
    link.href = `/projects/qiraat/${word.surah}/${search ? `?${search}` : ''}#v${word.verse}-${word.place}`;
    link.replaceChildren(`${word.surah}:${word.verse}`, el('small', '', nameOf.get(word.surah)));
    const forms = el('ul', 'qa-forms');
    forms.replaceChildren(...word.readings.map((reading, i) => {
      const form = el('li', 'qa-form');
      form.classList.toggle('is-match', isFiltered(query) && hits.includes(i));
      const text = el('p', 'qa-form__text');
      text.replaceChildren(
        arabic('qa-form__ar', reading.form),
        el('span', 'qa-form__latin', reading.latin),
        ...(i === word.printed ? [el('span', 'qa-form__tag', 'Printed text')] : []),
        ...(reading.tier === 'isolated' ? [el('span', 'qa-form__tag', 'Isolated report')] : []),
      );
      form.replaceChildren(text, strip(reading.who, picked), holders(reading));
      return form;
    }));
    item.replaceChildren(link, forms);
    return item;
  };

  const extend = (query: Query): void => {
    const batch = found.slice(shown, shown + PAGE);
    const rows = document.createDocumentFragment();
    rows.replaceChildren(...batch.map((entry) => row(entry, query)));
    list.appendChild(rows);
    shown += batch.length;
    more.hidden = shown >= found.length;
    more.textContent = `Show ${Math.min(PAGE, found.length - shown)} more of ${(found.length - shown).toLocaleString('en-US')}`;
  };

  const drawSpread = (place: Place | null): void => {
    const counts = new Map<number, number>();
    for (const { word } of found) counts.set(word.surah, (counts.get(word.surah) ?? 0) + 1);
    const most = Math.max(1, ...counts.values());
    for (const bar of bars) {
      const n = Number(bar.dataset.qaBar);
      const count = counts.get(n) ?? 0;
      bar.style.setProperty('--h', String(count / most));
      bar.title = `${n}. ${bar.dataset.name}: ${count}`;
    }
    const [top] = [...counts].sort((a, b) => b[1] - a[1]);
    if (spread) {
      spread.hidden = Boolean(place) || !top;
      const caption = spread.querySelector('[data-qa-peak]');
      if (caption && top) caption.textContent = `Most in ${nameOf.get(top[0])}: ${top[1]}`;
    }
  };

  const apply = (query: Query): void => {
    if (!words.length) return;
    section.dataset.center = query.who ? centerOf(query.who) : query.region;
    const typed = field.value.trim();
    const place = readPlace(typed, names);
    const unknown = Boolean(typed) && !place;
    found = unknown ? [] : words.flatMap((word) => {
      if (place && (word.surah !== place.surah || (place.verse && word.verse !== place.verse))) return [];
      const hits = matchWord(word, query);
      return hits ? [{ word, hits }] : [];
    });
    shown = 0;
    list.replaceChildren();
    extend(query);
    drawSpread(place);
    const verses = new Set(found.map(({ word }) => `${word.surah}:${word.verse}`)).size;
    const where = place ? ` of ${nameOf.get(place.surah)}` : '';
    status.textContent = unknown
      ? `No surah or verse is called “${typed}”. Try 2:125, 18 or al-Kahf.`
      : place?.verse && !found.length
        ? `No difference is recorded at ${place.surah}:${place.verse} for this choice.`
        : describeMatches(query, found.length, verses, where);
    if (empty) empty.hidden = found.length > 0 || unknown;
  };

  const syncPlace = (): void => {
    const url = new URL(location.href);
    if (field.value.trim()) url.searchParams.set('at', field.value.trim());
    else url.searchParams.delete('at');
    history.replaceState(history.state, '', url);
  };

  field.value = new URLSearchParams(location.search).get('at') ?? '';
  const controls = initControls(section, (query) => { void load().then(() => apply(query)); });
  if (!controls) return;

  /* The first reset also empties the field, which the shared controls do not know about. */
  for (const button of section.querySelectorAll<HTMLButtonElement>('[data-qa-reset]')) {
    button.addEventListener('click', () => { field.value = ''; syncPlace(); apply(controls.query()); });
  }

  function load(): Promise<void> {
    loading ??= fetch(source as string)
      .then((response) => {
        if (!response.ok) throw new Error(`The readings could not be loaded (${response.status}).`);
        return response.json() as Promise<IndexedWord[]>;
      })
      .then((data) => {
        words = data.map(([surah, verse, place, printed, noted, forms]) => ({
          surah, verse, place, printed, note: noted ? 'noted' : undefined,
          readings: forms.map(([form, latin, who, tier, ...outside]) => ({ form, latin, who, tier, outside })),
        }));
      })
      .catch((error: unknown) => {
        console.error(error);
        loading = null;
        (status as HTMLElement).textContent = 'The readings could not be loaded. Check the connection and change a filter to try again, or open a surah below.';
      });
    return loading;
  }

  let typing = 0;
  field.addEventListener('input', () => {
    window.clearTimeout(typing);
    typing = window.setTimeout(() => { syncPlace(); void load().then(() => apply(controls.query())); }, 160);
  });
  more.addEventListener('click', () => {
    const first = shown;
    extend(controls.query());
    list.children[first]?.querySelector('a')?.focus();
  });
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-qa-pick]')) {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      controls.set({ region: '', who: link.dataset.qaPick ?? '' });
      section.scrollIntoView();
      find('reader')?.focus({ preventScroll: true });
    });
  }

  section.querySelectorAll<HTMLElement>('[data-js-only]').forEach((node) => { node.hidden = false; });
  const start = (): void => { void load().then(() => apply(controls.query())); };
  if (location.search || !('IntersectionObserver' in window)) { start(); return; }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    start();
  }, { rootMargin: '600px' });
  observer.observe(section);
}
