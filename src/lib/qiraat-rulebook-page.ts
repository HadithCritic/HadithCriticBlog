/* The page of general rules: a menu that goes to a rule, and under each rule a
   menu of the surahs it is found in, which opens the surah on that rule alone. */
import { plural, surahHref } from './qiraat';

export function initRulebook(root: ParentNode): void {
  const book = root.querySelector<HTMLElement>('[data-qa-rulebook]');
  const bar = root.querySelector<HTMLFormElement>('[data-qa-rulebar]');
  const jump = bar?.querySelector('[data-qa-rule-jump]') as HTMLSelectElement | null;
  const source = book?.dataset.src;
  if (!book || !bar || !jump || !source || book.dataset.ready) return;
  book.dataset.ready = '1';

  bar.hidden = false;
  bar.addEventListener('submit', (event) => event.preventDefault());
  jump.addEventListener('change', () => {
    if (!jump.value) return;
    history.replaceState(history.state, '', `#${jump.value}`);
    document.getElementById(jump.value)?.scrollIntoView({ behavior: 'instant', block: 'start' });
  });

  const names = JSON.parse(book.dataset.surahs ?? '[]') as string[];
  const finds = [...book.querySelectorAll<HTMLElement>('[data-qa-find]')];
  const fill = (find: HTMLElement, counts: number[]): void => {
    const rule = find.dataset.qaFind ?? '';
    const select = find.querySelector('select');
    if (!select) return;
    select.replaceChildren(select.options[0], ...counts.flatMap((places, i) =>
      (places ? [new Option(`${i + 1}. ${names[i]} (${plural(places, 'place')})`, String(i + 1))] : [])));
    select.addEventListener('change', () => {
      if (select.value) location.assign(`${surahHref(Number(select.value))}?rule=${encodeURIComponent(rule)}`);
    });
    /* A page brought back by the Back button would keep the surah that was left for. */
    window.addEventListener('pageshow', () => { select.value = ''; });
    find.hidden = false;
  };

  fetch(source).then((response) => {
    if (!response.ok) throw new Error(`The places of the rules answered ${response.status}.`);
    return response.json() as Promise<Record<string, number[]>>;
  }).then((places) => {
    for (const find of finds) fill(find, places[find.dataset.qaFind ?? ''] ?? []);
  }).catch((error: unknown) => {
    /* The menus stay hidden. The rules themselves are all on the page. */
    console.error(error);
  });
}
