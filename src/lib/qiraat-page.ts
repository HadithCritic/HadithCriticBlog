/* A surah page of the Atlas: narrows the verses to the filter, marks the forms
   it asks for, and sets the chosen reader's or transmitter's forms into the
   verse text. The page lists everything before this runs. */
import { centerOf, describeMatches, formHeldBy, isFiltered, matchWord, pickedName, pickedSlots, writeQuery, type Query, type Reading } from './qiraat';
import { initControls } from './qiraat-controls';

interface WordNode {
  element: HTMLElement;
  link: HTMLAnchorElement | null;
  printed: string;
  forms: Array<{ element: HTMLElement; cells: HTMLElement[]; text: string }>;
  data: { note?: string; readings: Array<Pick<Reading, 'who' | 'tier' | 'outside'>> };
}

interface VerseNode {
  element: HTMLElement;
  jump: HTMLElement | null;
  words: WordNode[];
}

function readWord(element: HTMLElement, link: HTMLAnchorElement | null): WordNode {
  const forms = [...element.querySelectorAll<HTMLElement>('[data-form]')];
  return {
    element,
    link,
    printed: link?.textContent ?? '',
    forms: forms.map((form) => ({
      element: form,
      cells: [...form.querySelectorAll<HTMLElement>('.qa-strip i')],
      text: form.querySelector('.qa-form__ar')?.textContent ?? '',
    })),
    data: {
      note: 'noted' in element.dataset ? 'noted' : undefined,
      readings: forms.map((form) => ({
        who: form.dataset.who ?? '',
        tier: form.dataset.tier as Reading['tier'],
        outside: form.dataset.outside?.split(' '),
      })),
    },
  };
}

/** Sets the picked reader's form into the verse, or puts the printed one back. */
function setWord(word: WordNode, query: Query, slots: number[]): void {
  if (!word.link) return;
  const held = query.who ? formHeldBy(word.data, slots) : null;
  const printed = Number(word.element.dataset.printed);
  const changed = held !== null && held !== printed;
  word.link.textContent = changed ? word.forms[held].text : word.printed;
  word.link.classList.toggle('is-read', changed);
  word.link.classList.toggle('is-divided', Boolean(query.who) && held === null);
}

export function initSurahPage(root: ParentNode): void {
  const page = root.querySelector<HTMLElement>('[data-qa-surah]');
  if (!page || page.dataset.ready) return;
  page.dataset.ready = '1';
  const status = page.querySelector<HTMLElement>('[data-qa-status]');
  const text = page.querySelector<HTMLElement>('[data-qa-text]');
  const empty = page.querySelector<HTMLElement>('[data-qa-empty]');
  const carried = [...page.querySelectorAll<HTMLAnchorElement>('[data-qa-carry], [data-qa-elsewhere]')];
  const verses: VerseNode[] = [...page.querySelectorAll<HTMLElement>('[data-verse]')].map((element) => ({
    element,
    jump: page.querySelector<HTMLElement>(`[data-qa-jump="${element.dataset.verse}"]`),
    words: [...element.querySelectorAll<HTMLElement>('[data-word]')].map((word, i) =>
      readWord(word, element.querySelector<HTMLAnchorElement>(`[data-word-link="${i}"]`))),
  }));

  const apply = (query: Query): void => {
    const slots = pickedSlots(query);
    const filtered = isFiltered(query);
    let shownWords = 0;
    let shownVerses = 0;
    for (const verse of verses) {
      let any = false;
      for (const word of verse.words) {
        const hits = matchWord(word.data, query);
        word.element.hidden = hits === null;
        word.link?.classList.toggle('is-quiet', hits === null);
        word.forms.forEach((form, i) => {
          form.element.classList.toggle('is-match', filtered && Boolean(hits?.includes(i)));
          form.cells.forEach((cell, slot) => cell.classList.toggle('is-faint', slots.length > 0 && !slots.includes(slot)));
        });
        setWord(word, query, slots);
        if (hits !== null) { any = true; shownWords += 1; }
      }
      verse.element.hidden = !any;
      if (verse.jump) verse.jump.hidden = !any;
      if (any) shownVerses += 1;
    }
    page.dataset.center = query.who ? centerOf(query.who) : query.region;
    if (status) status.textContent = describeMatches(query, shownWords, shownVerses, '');
    if (text) {
      text.hidden = !query.who;
      text.textContent = query.who ? `The verses are set in the forms of ${pickedName(query)}. A dotted word has more than one form in this reading, or a pronunciation with no spelling of its own. General rules of recitation are not applied.` : '';
    }
    if (empty) empty.hidden = shownWords > 0;
    for (const link of carried) {
      const url = new URL(link.href);
      url.search = writeQuery(new URLSearchParams(), query).toString();
      link.href = url.href;
    }
  };

  const controls = initControls(page, apply);
  if (!controls) return;
  apply(controls.query());
  /* Filtering changes where a linked verse sits, so go to it again. */
  if (location.hash && isFiltered(controls.query())) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
}
