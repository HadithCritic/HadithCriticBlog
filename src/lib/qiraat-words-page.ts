/* The words of a surah page: read back from the page, narrowed to a query, with
   the forms it asks for marked, and the chosen reader's or transmitter's forms
   set into the verse. */
import { formHeldBy, isFiltered, matchWord, type Query, type Reading } from './qiraat';
import type { WordSense } from './qiraat-english';
import type { RasmKind, WordRasm } from './qiraat-rasm';

export interface WordNode {
  element: HTMLElement;
  link: HTMLAnchorElement | null;
  printed: string;
  forms: Array<{ element: HTMLElement; cells: HTMLElement[]; text: string }>;
  data: { note?: string; sense?: WordSense; rasm?: Pick<WordRasm, 'kind' | 'spelling'>; readings: Array<Pick<Reading, 'who' | 'tier' | 'outside'>> };
}

function readWord(element: HTMLElement, link: HTMLAnchorElement | null): WordNode {
  const forms = [...element.querySelectorAll<HTMLElement>('[data-form]')];
  const { rasm, spelling, says, same } = element.dataset;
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
      sense: says && same ? { says, same: same as WordSense['same'] } : undefined,
      rasm: rasm && spelling ? { kind: rasm as RasmKind, spelling } : undefined,
      readings: forms.map((form) => ({
        who: form.dataset.who ?? '',
        tier: form.dataset.tier as Reading['tier'],
        outside: form.dataset.outside?.split(' '),
      })),
    },
  };
}

export const readWords = (card: HTMLElement): WordNode[] =>
  [...card.querySelectorAll<HTMLElement>('[data-word]')].map((word, i) =>
    readWord(word, card.querySelector<HTMLAnchorElement>(`[data-word-link="${i}"]`)));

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

/** Narrows a verse's words to a query. Returns how many are left. Where the words are not listed, nothing links to them. */
export function showWords(words: WordNode[], query: Query, slots: number[], listed: boolean): number {
  const filtered = isFiltered(query);
  return words.reduce((shown, word) => {
    const hits = matchWord(word.data, query);
    word.element.hidden = hits === null;
    word.link?.classList.toggle('is-quiet', hits === null);
    word.forms.forEach((form, i) => {
      form.element.classList.toggle('is-match', filtered && Boolean(hits?.includes(i)));
      form.cells.forEach((cell, slot) => cell.classList.toggle('is-faint', slots.length > 0 && !slots.includes(slot)));
    });
    setWord(word, query, slots);
    if (listed) word.link?.setAttribute('href', `#${word.element.id}`);
    else word.link?.removeAttribute('href');
    return shown + (hits === null ? 0 : 1);
  }, 0);
}

/** Shows every word of a verse, for one that was asked for by its number. */
export function showAllWords(words: WordNode[]): void {
  for (const word of words) {
    word.element.hidden = false;
    word.link?.classList.remove('is-quiet');
  }
}
