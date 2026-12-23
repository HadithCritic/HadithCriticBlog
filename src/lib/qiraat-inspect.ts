/* The search on the Atlas front page: the filter of the surah pages, over the
   words of the whole Qur'an, with menus for a surah and a verse. It draws where the
   matching words fall across the 114 surahs and lists them under their verses, a
   page at a time. The readings come from /projects/qiraat/data/readings.json, and
   the verses from a file for each surah as its results are shown. */
import { centerOf, describeMatches, holdersOf, isFiltered, MARKS, matchWord, pickedSlots, plural, readPlace, unbroken, versePieces, writeQuery, type Mark, type Place, type Query } from './qiraat';
import { initControls } from './qiraat-controls';
import { APART_NOTE, englishParts, followsVerse, senseOf, type WordEnglish, type WordSense } from './qiraat-english';
import { rasmNote, type RasmKind, type WordRasm } from './qiraat-rasm';
import type { TierId } from '../data/quran/qiraat-readers';

/** Surah, verse, word within the verse's list, printed form, whether it has a note, the forms,
    then their English and its note: 1 where the forms differ in pronunciation only. Then how
    they differ in the skeletal text, or 0 where they do not, and what separates forms with the
    same English in a word whose other forms change it. */
export type IndexedWord = [number, number, number, number, 0 | 1, IndexedForm[], string, 0 | 1 | string, 0 | IndexedRasm, 0 | WordSense['same']];
/** Kind, the spelling of each form, and what the codices have. */
export type IndexedRasm = [RasmKind, string, string?];
/** Form, letters, witnesses, tier, then any readers it is reported from otherwise. */
export type IndexedForm = [string, string, string, TierId, ...string[]];
/** The verses of a surah in which a word differs: Arabic, English, then the first and last word of each variant. */
export type SurahTexts = Record<string, [string, string, Array<[number, number]>]>;

interface Word {
  surah: number;
  verse: number;
  place: number;
  printed: number;
  note?: string;
  english: WordEnglish;
  sense: WordSense;
  rasm?: WordRasm;
  readings: Array<{ form: string; latin: string; who: string; tier: TierId; outside: string[] }>;
}

/** A verse with the words of it that match, and which of their forms do. */
interface Result {
  surah: number;
  verse: number;
  found: Array<{ word: Word; hits: number[] }>;
}

const PAGE = 12;

function readIndexed([surah, verse, place, printed, noted, forms, en, said, rasm, same]: IndexedWord): Word {
  const english: WordEnglish = { en, ...(said === 1 ? { sound: true } : said ? { note: said } : {}), ...(same ? { same } : {}) };
  return {
    surah, verse, place, printed, english,
    note: noted ? 'noted' : undefined,
    sense: senseOf(english, forms.length),
    rasm: rasm ? { kind: rasm[0], spelling: rasm[1], note: rasm[2] } : undefined,
    readings: forms.map(([form, latin, who, tier, ...outside]) => ({ form, latin, who, tier, outside })),
  };
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

const arabic = (tag: 'span' | 'p', className: string, text = ''): HTMLElement => {
  const node = el(tag, className, text);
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
  const list = el('ul', 'qa-who');
  list.replaceChildren(...holdersOf(reading).map((group) => {
    const line = el('li');
    const center = el('b', '', group.name);
    center.dataset.center = group.center;
    line.replaceChildren(center, ' ', ...group.holders.flatMap((holder, i) => [
      i ? ', ' : '',
      unbroken(holder.name),
      ...(holder.aside ? [el('small', '', ` (${holder.aside})`)] : []),
    ]));
    return line;
  }));
  return list;
}

function says(en: string, form: number): HTMLElement {
  const node = el('p', 'qa-form__says');
  node.replaceChildren(...englishParts(en, form).map((part) => (part.mark ? el('mark', '', part.text) : part.text)));
  return node;
}

function englishNote({ sound, note }: WordEnglish): HTMLElement[] {
  if (sound) return [el('p', 'qa-word__note qa-word__note--sound', 'Pronunciation only')];
  return note ? [el('p', 'qa-word__note', note)] : [];
}

function skeletonNote(rasm: WordRasm | undefined): HTMLElement[] {
  if (!rasm) return [];
  const node = el('p', 'qa-word__note');
  node.replaceChildren(el('b', '', 'Skeletal text'), ` ${rasmNote(rasm)}`);
  return [node];
}

const texts = new Map<number, Promise<SurahTexts>>();

/** The verses of a surah. Results still list their words when these cannot be had, so a failure is only logged. */
function textsOf(surah: number): Promise<SurahTexts> {
  const known = texts.get(surah);
  if (known) return known;
  const asked = fetch(`/projects/qiraat/data/verses/${surah}.json`)
    .then((response) => {
      if (!response.ok) throw new Error(`The verses of surah ${surah} could not be loaded (${response.status}).`);
      return response.json() as Promise<SurahTexts>;
    })
    .catch((error: unknown) => {
      console.error(error);
      texts.delete(surah);
      return {};
    });
  texts.set(surah, asked);
  return asked;
}

function byVerse(found: Result['found']): Result[] {
  const results = new Map<string, Result>();
  for (const entry of found) {
    const { surah, verse } = entry.word;
    const key = `${surah}:${verse}`;
    const result = results.get(key) ?? { surah, verse, found: [] };
    results.set(key, { ...result, found: [...result.found, entry] });
  }
  return [...results.values()];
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
  const surahPick = section.querySelector('[data-qa-surah-pick]') as HTMLSelectElement | null;
  const versePick = section.querySelector('[data-qa-verse-pick]') as HTMLSelectElement | null;
  const spread = find('spread');
  const source = section.dataset.src;
  if (!list || !status || !more || !surahPick || !versePick || !source) return;

  const bars = [...section.querySelectorAll<HTMLElement>('[data-qa-bar]')];
  const names = bars.map((bar) => ({ n: Number(bar.dataset.qaBar), latin: bar.dataset.name ?? '' }));
  const nameOf = new Map(names.map(({ n, latin }) => [n, latin]));
  let words: Word[] = [];
  let results: Result[] = [];
  let shown = 0;
  /* Counts the searches, so that verses that arrive late for an earlier one are dropped. */
  let search = 0;
  let loading: Promise<void> | null = null;

  const wordItem = ({ word, hits }: Result['found'][number], verse: string | undefined, query: Query): HTMLElement => {
    const picked = pickedSlots(query);
    const item = el('li', 'qa-word');
    const forms = el('ul', 'qa-forms');
    forms.replaceChildren(...word.readings.map((reading, i) => {
      const form = el('li', 'qa-form');
      form.classList.toggle('is-match', isFiltered(query) && hits.includes(i));
      const text = el('p', 'qa-form__text');
      text.replaceChildren(
        arabic('span', 'qa-form__ar', reading.form),
        el('span', 'qa-form__latin', reading.latin),
        ...(i === word.printed ? [el('span', 'qa-form__tag', 'Printed text')] : []),
        ...(reading.tier === 'isolated' ? [el('span', 'qa-form__tag', 'Isolated report')] : []),
      );
      const held = el('div', 'qa-form__held');
      held.replaceChildren(says(word.english.en, i), holders(reading));
      form.replaceChildren(text, strip(reading.who, picked), held);
      return form;
    }));
    const apart = verse && !followsVerse(word.english.en, word.printed, verse);
    item.replaceChildren(forms, ...(apart ? [el('p', 'qa-word__note', APART_NOTE)] : []), ...englishNote(word.english), ...skeletonNote(word.rasm));
    return item;
  };

  /** The verse as the surah pages have it, with the words listed under it marked in the Arabic. */
  const verseHead = ({ surah, verse, found }: Result, text: SurahTexts[string] | undefined, query: Query): HTMLElement => {
    const carried = writeQuery(new URLSearchParams(), query).toString();
    const linkTo = (place: number, className = ''): HTMLAnchorElement => {
      const link = el('a', className);
      link.href = `/projects/qiraat/${surah}/${carried ? `?${carried}` : ''}#v${verse}-${place}`;
      return link;
    };
    const head = el('div', 'qa-verse');
    const number = el('h3', 'qa-verse__no');
    const ref = linkTo(found[0].word.place, 'qa-result__ref');
    ref.replaceChildren(`${surah}:${verse}`, el('small', '', nameOf.get(surah)));
    number.replaceChildren(ref);
    head.replaceChildren(number);
    if (!text) return head;
    const [quran, english, places] = text;
    const line = arabic('p', 'qa-verse__ar');
    const listed = found.map(({ word }) => word.place);
    line.replaceChildren(...versePieces(quran, listed.map((place) => ({ at: places[place - 1] }))).flatMap((piece, i) => {
      const space = i ? ' ' : '';
      if (piece.word === undefined) return [space, piece.text];
      const link = linkTo(listed[piece.word]);
      link.textContent = piece.text;
      return [space, link];
    }));
    head.replaceChildren(number, line, ...(english ? [el('p', 'qa-verse__en', english)] : []));
    return head;
  };

  /** The centers' names over the strips, as the page has them over its first figure. */
  const axis = (): HTMLElement[] => {
    const names = document.querySelector('.qa-axis')?.cloneNode(true);
    if (!names) return [];
    const head = el('div', 'qa-head');
    head.replaceChildren(names);
    return [head];
  };

  const card = (result: Result, text: SurahTexts[string] | undefined, query: Query): HTMLElement => {
    const item = el('li', 'pl-sheet qa-sheet qa-card qa-result');
    const body = el('div', 'qa-card__words');
    const list = el('ol', 'qa-words');
    list.replaceChildren(...result.found.map((entry) => wordItem(entry, text?.[1], query)));
    body.replaceChildren(...axis(), list);
    item.replaceChildren(verseHead(result, text, query), body);
    return item;
  };

  /** Lists the next page of verses once their texts are in. The first page replaces what an earlier search left. */
  const extend = async (query: Query): Promise<void> => {
    const asked = search;
    const first = shown;
    const batch = results.slice(first, first + PAGE);
    const surahs = [...new Set(batch.map(({ surah }) => surah))];
    const loaded = new Map(await Promise.all(surahs.map(async (surah) => [surah, await textsOf(surah)] as const)));
    if (asked !== search || first !== shown) return;
    const rows = document.createDocumentFragment();
    rows.replaceChildren(...batch.map((result) => card(result, loaded.get(result.surah)?.[result.verse], query)));
    if (first) list.appendChild(rows);
    else list.replaceChildren(rows);
    shown = first + batch.length;
    const left = results.length - shown;
    more.hidden = left <= 0;
    more.textContent = `Show ${Math.min(PAGE, left)} more of ${plural(left, 'verse')}`;
  };

  const drawSpread = (place: Place | null): void => {
    const counts = new Map<number, number>();
    for (const { surah, found } of results) counts.set(surah, (counts.get(surah) ?? 0) + found.length);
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

  /** The surah and verse in the menus, as "2" or "2:125". */
  const chosenPlace = (): string => (versePick.value ? `${surahPick.value}:${versePick.value}` : surahPick.value);

  /** Lists the verses of the surah in the menu. */
  const fillVerses = (verse = ''): void => {
    const count = Number(surahPick.selectedOptions[0]?.dataset.verses ?? 0);
    versePick.replaceChildren(versePick.options[0], ...Array.from({ length: count }, (_, i) => new Option(`Verse ${i + 1}`, String(i + 1))));
    versePick.value = Number(verse) <= count ? verse : '';
    versePick.disabled = !count;
  };

  const apply = (asked: Query): void => {
    if (!words.length) return;
    /* The search is over words, so a view of the rules carried in an address is left out. */
    const query: Query = { ...asked, view: '', rule: '' };
    section.dataset.center = query.who ? centerOf(query.who) : query.region;
    const place = readPlace(chosenPlace(), names);
    const found = words.flatMap((word) => {
      if (place && (word.surah !== place.surah || (place.verse && word.verse !== place.verse))) return [];
      const hits = matchWord(word, query);
      return hits ? [{ word, hits }] : [];
    });
    results = byVerse(found);
    shown = 0;
    search += 1;
    void extend(query);
    drawSpread(place);
    const where = place ? ` of ${nameOf.get(place.surah)}` : '';
    status.textContent = place?.verse && !found.length
      ? `No word differs at ${place.surah}:${place.verse} for this choice.`
      : describeMatches(query, found.length, results.length, where);
    if (empty) empty.hidden = found.length > 0;
  };

  const syncPlace = (): void => {
    const url = new URL(location.href);
    if (chosenPlace()) url.searchParams.set('at', chosenPlace());
    else url.searchParams.delete('at');
    history.replaceState(history.state, '', url);
  };

  const linked = readPlace(new URLSearchParams(location.search).get('at') ?? '', names);
  surahPick.value = linked ? String(linked.surah) : '';
  fillVerses(String(linked?.verse ?? ''));
  const controls = initControls(section, (query) => { void load().then(() => apply(query)); });
  if (!controls) return;

  /* A reset also empties the place, which the shared controls do not know about. */
  for (const button of section.querySelectorAll<HTMLButtonElement>('[data-qa-reset]')) {
    button.addEventListener('click', () => { surahPick.value = ''; fillVerses(); syncPlace(); apply(controls.query()); });
  }

  function load(): Promise<void> {
    loading ??= fetch(source as string)
      .then((response) => {
        if (!response.ok) throw new Error(`The readings could not be loaded (${response.status}).`);
        return response.json() as Promise<IndexedWord[]>;
      })
      .then((data) => {
        words = data.map(readIndexed);
      })
      .catch((error: unknown) => {
        console.error(error);
        loading = null;
        (status as HTMLElement).textContent = 'The readings could not be loaded. Check the connection and change a filter to try again, or open a surah below.';
      });
    return loading;
  }

  const onPlace = (): void => { syncPlace(); void load().then(() => apply(controls.query())); };
  surahPick.addEventListener('change', () => { fillVerses(); onPlace(); });
  versePick.addEventListener('change', onPlace);
  more.addEventListener('click', () => {
    const first = shown;
    void extend(controls.query()).then(() => list.children[first]?.querySelector('a')?.focus());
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
