/* What al-Kashshāf's pages add to the book reader: a verse that is on another
   page of its surah opens there, and a link to a note opens the list it is in.
   Addresses are built only from whole numbers read off the page. */

const BASE = '/projects/tafsir/zamakhshari/';

/** The page of the surah a verse is on: the last that starts at or before it. */
export function pageOfVerse(starts: number[], verse: number): number {
  return Math.max(0, starts.findLastIndex((start) => start <= verse));
}

function follow(reader: HTMLElement): void {
  const id = location.hash.slice(1);
  const target = /^[a-z]\d+(?:-\d+)?$/.test(id) ? document.getElementById(id) : null;
  if (target) {
    const list = target.closest('details');
    if (list && !list.open) {
      list.open = true;
      target.scrollIntoView();
    }
    return;
  }
  const verse = Number(/^v(\d{1,3})$/.exec(id)?.[1]);
  const surah = Number(reader.dataset.surah);
  const starts = (reader.dataset.starts ?? '').split(',').map(Number).filter(Number.isInteger);
  if (!verse || !Number.isInteger(surah) || starts.length < 2) return;
  const page = pageOfVerse(starts, verse);
  const path = `${BASE}${surah}/${page ? `from/${starts[page]}/` : ''}`;
  if (path !== location.pathname) location.replace(`${path}#v${verse}`);
}

export function initKashshaf(): void {
  const reader = document.querySelector<HTMLElement>('[data-tx-reader][data-work="zamakhshari"]');
  if (!reader) return;
  follow(reader);
  addEventListener('hashchange', () => follow(reader));
}
