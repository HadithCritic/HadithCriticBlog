/* Search in the tafsir readers: an ayah by its number, a surah by its name,
   words in the commentary on show, and words in the ayahs of the Qur'an, whose
   text is fetched the first time it is needed
   (/projects/tafsir/ayahs.json). */
import { foldSearch, parseReference, readerHref, type TafsirWorkId } from './tafsir-address';

type Ayahs = [string, string][][];
const MOST = 30;
const MOST_HERE = 6;
const AROUND = 60;

interface Surah { n: number; name: string; verses: number; open: boolean }

let loading: Promise<Ayahs> | null = null;
function loadAyahs(): Promise<Ayahs> {
  loading ??= fetch('/projects/tafsir/ayahs.json').then(async (response) => {
    if (!response.ok) throw new Error(`ayahs.json: ${response.status}`);
    const data: unknown = await response.json();
    if (!Array.isArray(data) || data.length !== 114) throw new Error('ayahs.json: unexpected shape');
    return data as Ayahs;
  }).catch((error: unknown) => {
    loading = null; /* So that "Try again" does. */
    throw error;
  });
  return loading;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', props: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), text ? { textContent: text } : {}, props);
}

function group(title: string, rows: HTMLElement[]): HTMLElement {
  const box = element('section');
  const list = element('ul');
  for (const row of rows) list.appendChild(element('li')).appendChild(row);
  box.appendChild(element('h2', title));
  box.appendChild(list);
  return box;
}

function row(href: string, label: string, text = '', lang = ''): HTMLAnchorElement {
  const link = element('a', '', { href });
  link.appendChild(element('strong', label));
  if (text) link.appendChild(element('span', text, lang ? { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' } : {}));
  return link;
}

/** The words around the first place a passage has what was typed. */
function around(text: string, words: string): string {
  const parts = text.replace(/\s+/g, ' ').trim().split(' ');
  const first = foldSearch(words).split(' ')[0];
  const at = Math.max(0, parts.findIndex((part) => foldSearch(part).includes(first)));
  const from = Math.max(0, at - 5);
  const cut = parts.slice(from, from + AROUND / 3).join(' ');
  return `${from ? '… ' : ''}${cut}${from + AROUND / 3 < parts.length ? ' …' : ''}`;
}

export function initSearch(reader: HTMLElement, work: TafsirWorkId, surahNow: () => number | null): void {
  const dialog = reader.querySelector<HTMLDialogElement>('[data-tx-dialog]');
  const input = reader.querySelector<HTMLInputElement>('[data-tx-query]');
  const found = reader.querySelector<HTMLElement>('[data-tx-found]');
  if (!dialog || !input || !found) return;
  const surahs: Surah[] = [...reader.querySelectorAll<HTMLOptionElement>('[data-tx-surah] option[data-verses]')].map((option) => ({
    n: Number(option.value),
    name: (option.textContent ?? '').replace(/^\d+\.\s*/, ''),
    verses: Number(option.dataset.verses),
    open: !option.disabled,
  }));
  let run = 0;

  const here = (words: string): HTMLElement[] => {
    const places = [...reader.querySelectorAll<HTMLElement>('[data-tx-find], .tb-report, .tb-say, .tk-row')]
      .filter((node) => node.checkVisibility() && foldSearch(node.textContent ?? '').includes(foldSearch(words)));
    return places.slice(0, MOST_HERE).map((node) => {
      const link = row('#', 'On this page', around(node.innerText, words), node.closest('[lang="ar"]') ? 'ar' : 'en');
      link.addEventListener('click', (event) => {
        event.preventDefault();
        dialog.close();
        node.scrollIntoView({ block: 'center' });
        node.classList.add('is-found');
        setTimeout(() => node.classList.remove('is-found'), 2400);
      });
      return link;
    });
  };

  const show = async (): Promise<void> => {
    const turn = ++run;
    const typed = input.value.trim();
    if (!typed) {
      found.replaceChildren(element('p', 'Type an ayah such as 2:255, the name of a surah, or words in Arabic or English.'));
      return;
    }
    const at = parseReference(typed, surahNow() ?? 1);
    if (at) {
      const surah = surahs.find((item) => item.n === at.surah);
      if (!surah) found.replaceChildren(element('p', `There is no surah ${at.surah}. The Qur’an has 114.`));
      else if (at.verse < 1 || at.verse > surah.verses) found.replaceChildren(element('p', `${surah.name} has ${surah.verses} ayahs.`));
      else if (!surah.open) found.replaceChildren(element('p', `This commentary has nothing on ${surah.name}.`), group('Read it elsewhere', [row(readerHref('tabari', at.surah, at.verse), `${at.surah}:${at.verse}`, 'al-Ṭabarī')]));
      else found.replaceChildren(group('Go to', [row(readerHref(work, at.surah, at.verse), `${at.surah}:${at.verse}`, surah.name)]));
      return;
    }
    const words = foldSearch(typed);
    const names = surahs.filter((surah) => surah.open && foldSearch(surah.name).includes(words)).slice(0, 5)
      .map((surah) => row(readerHref(work, surah.n, null), `${surah.n}`, surah.name));
    const first = [...(names.length ? [group('Surahs', names)] : [])];
    if (words.length < 3) {
      found.replaceChildren(...first, element('p', 'Type at least three letters to search the text.'));
      return;
    }
    const inPage = here(typed);
    if (inPage.length) first.push(group('In this commentary', inPage));
    const wait = element('p', 'Loading the ayahs…', { className: 'tx-loading' });
    found.replaceChildren(...first, wait);
    try {
      const ayahs = await loadAyahs();
      if (turn !== run) return;
      const hits = ayahs.flatMap((list, s) => list.flatMap(([ar, en], v) => {
        const lang = foldSearch(ar).includes(words) ? 'ar' : foldSearch(en).includes(words) ? 'en' : null;
        return lang ? [{ s: s + 1, v: v + 1, text: lang === 'ar' ? ar : en, lang }] : [];
      }));
      const rows = hits.slice(0, MOST).map((hit) => row(readerHref(work, hit.s, hit.v), `${hit.s}:${hit.v}`, hit.text, hit.lang));
      const title = hits.length > MOST ? `Ayahs, the first ${MOST} of ${hits.length}` : `Ayahs (${hits.length})`;
      const nothing = element('p', `Nothing found for “${typed}”. Try fewer words, or an ayah such as 2:255.`);
      found.replaceChildren(...first, ...(rows.length ? [group(title, rows)] : first.length ? [] : [nothing]));
    } catch {
      if (turn !== run) return;
      const again = element('button', 'Try again', { type: 'button' });
      again.addEventListener('click', () => void show());
      const line = element('p', 'The ayahs could not be loaded. Check your connection. ', { className: 'tx-failed' });
      line.appendChild(again);
      found.replaceChildren(...first, line);
    }
  };

  let timer = 0;
  input.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(() => void show(), 160); });
  dialog.querySelector('form')?.addEventListener('submit', (event) => {
    /* Enter opens the first result; the button closes. */
    if ((event as SubmitEvent).submitter === document.activeElement) return;
    event.preventDefault();
    clearTimeout(timer);
    void show().then(() => found.querySelector<HTMLAnchorElement>('a')?.click());
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || (event.target as HTMLElement).closest('a')) dialog.close();
  });
  const open = (): void => { dialog.showModal(); input.select(); void show(); };
  reader.querySelector('[data-tx-search]')?.addEventListener('click', open);
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || dialog.open || (event.target as HTMLElement).closest('input, select, textarea, dialog')) return;
    event.preventDefault();
    open();
  });
}
