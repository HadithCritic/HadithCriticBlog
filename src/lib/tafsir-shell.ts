/* The tafsir reader's controls (components/tafsir/reader/ReaderFrame.astro).
   Every page can be read, and every link followed, without this script. */
import { flashCopied, shareText } from './clipboard';
import { asWork, hasVersePages, readerHref, wholeNumber, type TafsirWorkId } from './tafsir-address';
import { initSearch } from './tafsir-search';

const KEYS = { lang: 'hc-tafsir-lang', size: 'hc-tafsir-size', tone: 'hc-tafsir-tone', last: 'hc-tafsir-last' } as const;
const SIZES = [0.8, 0.9, 1, 1.12, 1.25, 1.4, 1.55, 1.7];

function remember(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* Storage can be disabled: the choice lasts for this page. */
  }
}

/* Not ParentNode: the Cloudflare types the project loads declare an Element of their own. */
type Root = Pick<Document, 'querySelector' | 'querySelectorAll'>;
const one = <T extends HTMLElement>(root: Root, selector: string): T | null => root.querySelector<T>(selector);
const many = <T extends HTMLElement>(root: Root, selector: string): T[] => [...root.querySelectorAll<T>(selector)];
const menuOf = (root: Root, selector: string): HTMLSelectElement | null => [...root.querySelectorAll('select')].find((menu) => menu.matches(selector)) ?? null;

/* ── Display ─────────────────────────────────────────────────────── */

function initSettings(reader: HTMLElement): void {
  const langs = many<HTMLButtonElement>(reader, '[data-tx-lang]');
  const showLang = (): void => langs.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.txLang === reader.dataset.lang)));
  langs.forEach((button) => button.addEventListener('click', () => {
    reader.dataset.lang = button.dataset.txLang;
    remember(KEYS.lang, button.dataset.txLang!);
    /* The address says which language it shows, so it can be sent to someone. */
    const url = new URL(location.href);
    url.searchParams.set('lang', button.dataset.txLang!);
    history.replaceState(null, '', url);
    showLang();
  }));
  showLang();

  const now = one<HTMLOutputElement>(reader, '[data-tx-size-now]');
  let size = Number(getComputedStyle(reader).getPropertyValue('--tx-size')) || 1;
  const steps = many<HTMLButtonElement>(reader, '[data-tx-size]');
  const showSize = (): void => {
    if (now) now.value = `${Math.round(size * 100)}%`;
    steps.forEach((button) => (button.disabled = size === (button.dataset.txSize === '1' ? SIZES.at(-1) : SIZES[0])));
  };
  steps.forEach((button) => button.addEventListener('click', () => {
    const at = SIZES.reduce((best, value, index) => (Math.abs(value - size) < Math.abs(SIZES[best] - size) ? index : best), 0);
    size = SIZES[Math.min(SIZES.length - 1, Math.max(0, at + Number(button.dataset.txSize)))];
    reader.style.setProperty('--tx-size', String(size));
    remember(KEYS.size, String(size));
    showSize();
  }));
  showSize();

  const tones = many<HTMLButtonElement>(reader, '[data-tx-tone]');
  const root = document.documentElement;
  const showTone = (): void => tones.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.txTone === (root.dataset.tone ?? 'auto'))));
  tones.forEach((button) => button.addEventListener('click', () => {
    const tone = button.dataset.txTone!;
    if (tone === 'auto') delete root.dataset.tone;
    else root.dataset.tone = tone;
    remember(KEYS.tone, tone === 'auto' ? null : tone);
    showTone();
  }));
  showTone();

  /* The settings hang from the bar wherever it stands, under the head of the page or at the top of the window. */
  const settings = one(reader, '#tx-settings');
  settings?.addEventListener('beforetoggle', () => {
    const bar = one(reader, '[data-tx-bar]');
    if (bar) settings.style.setProperty('--under-bar', `${Math.max(0, bar.getBoundingClientRect().bottom) + 8}px`);
  });
}

/* ── Contents ────────────────────────────────────────────────────── */

function initSide(reader: HTMLElement): void {
  const side = one(reader, '#tx-side');
  const button = one(reader, '[data-tx-side]');
  const scrim = one(reader, '[data-tx-scrim]');
  if (!side || !button || !scrim) return;
  let open = false;
  const show = (): void => {
    button.setAttribute('aria-expanded', String(open));
    side.inert = !open;
    side.toggleAttribute('data-open', open);
    scrim.hidden = !open;
    document.documentElement.classList.toggle('tx-locked', open);
  };
  const current = (): void => {
    for (const link of many(side, '[aria-current]')) {
      const list = link.closest('ol')!;
      list.scrollTop = link.offsetTop - list.offsetTop - list.clientHeight / 2;
    }
  };
  const close = (): void => {
    if (!open) return;
    open = false;
    show();
    button.focus();
  };
  button.addEventListener('click', () => {
    open = !open;
    show();
    if (open) { current(); side.focus(); }
  });
  one(side, '[data-tx-side-close]')?.addEventListener('click', close);
  scrim.addEventListener('click', close);
  side.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
  side.addEventListener('click', (event) => { if ((event.target as HTMLElement).closest('a[href^="#"]')) close(); });
  show();

  const filter = one<HTMLInputElement>(side, '[data-tx-filter]');
  const empty = one(side, '[data-tx-filter-empty]');
  filter?.addEventListener('input', () => {
    const words = filter.value.normalize('NFD').replace(/[\u0300-\u036fʿʾ’']/g, '').trim().toLowerCase();
    let shown = 0;
    for (const row of many(side, '[data-find]')) {
      row.hidden = !row.dataset.find!.includes(words);
      if (!row.hidden) shown++;
    }
    if (empty) empty.hidden = shown > 0;
  });
}

/* ── Notes ───────────────────────────────────────────────────────── */

function initNotes(reader: HTMLElement): void {
  const pop = one(reader, '[data-tx-pop]');
  if (!pop?.showPopover) return;
  let opener: HTMLElement | null = null;
  reader.addEventListener('click', (event) => {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-hx-pop]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (pop.matches(':popover-open') && opener === link) { pop.hidePopover(); return; }
    opener = link;
    const top = document.createElement('p');
    top.className = 'tx-pop__top';
    top.textContent = link.dataset.hxPop ?? '';
    const body = (target.querySelector('.nb') ?? target).cloneNode(true) as HTMLElement;
    body.removeAttribute('id');
    body.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    const go = document.createElement('a');
    go.className = 'tx-pop__go';
    go.href = link.hash;
    go.textContent = pop.dataset.go ?? 'Show it on the page';
    go.addEventListener('click', () => {
      const list = target.closest('details');
      if (list) list.open = true;
      pop.hidePopover();
    });
    const arabic = Boolean(link.closest('[lang="ar"]'));
    pop.lang = arabic ? 'ar' : 'en';
    pop.dir = arabic ? 'rtl' : 'ltr';
    pop.setAttribute('aria-label', link.dataset.hxPop || 'Note');
    pop.replaceChildren(top, body, go);
    if (pop.matches(':popover-open')) pop.hidePopover();
    pop.showPopover();
    /* Beside the mark where there is room; CSS makes it a sheet on a phone. */
    const mark = link.getBoundingClientRect();
    const [width, height] = [pop.offsetWidth, pop.offsetHeight];
    pop.style.setProperty('--x', `${Math.min(innerWidth - width - 12, Math.max(12, mark.left + mark.width / 2 - width / 2))}px`);
    pop.style.setProperty('--y', `${mark.bottom + height + 16 < innerHeight ? mark.bottom + 8 : Math.max(12, mark.top - height - 8)}px`);
    pop.focus({ preventScroll: true });
  });
  pop.addEventListener('toggle', (event) => {
    if ((event as ToggleEvent).newState === 'closed' && (document.activeElement === document.body || pop.contains(document.activeElement))) opener?.focus({ preventScroll: true });
  });
}

/* ── Going from place to place ───────────────────────────────────── */

interface Place { work: TafsirWorkId; surah: number | null; ayah: number | null }

function initPlace(reader: HTMLElement, work: TafsirWorkId): Place {
  const works = menuOf(reader, '[data-tx-work]');
  const surahs = menuOf(reader, '[data-tx-surah]');
  const ayahs = menuOf(reader, '[data-tx-ayah]');
  const place: Place = { work, surah: wholeNumber(reader.dataset.surah), ayah: wholeNumber(reader.dataset.ayah) };
  const go = (href: string): void => {
    if (new URL(href, location.href).pathname !== location.pathname) reader.dataset.busy = '';
    location.assign(href);
  };
  works?.addEventListener('change', () => {
    const other = asWork(works.value);
    if (!other) return;
    go(place.surah ? readerHref(other, place.surah, place.ayah) : `/projects/tafsir/${other}/${hasVersePages(other) ? '1/' : ''}`);
  });
  surahs?.addEventListener('change', () => {
    const surah = wholeNumber(surahs.value);
    if (surah) go(readerHref(work, surah, hasVersePages(work) ? 1 : null));
  });
  ayahs?.addEventListener('change', () => {
    if (!place.surah) return;
    const ayah = wholeNumber(ayahs.value);
    if (hasVersePages(work)) go(readerHref(work, place.surah, ayah));
    else if (ayah) location.hash = `v${ayah}`;
  });
  one(reader, '[data-tx-pick]')?.addEventListener('submit', (event) => event.preventDefault());
  /* A page kept by the browser comes back with the choice that left it. */
  addEventListener('pageshow', (event) => {
    delete reader.dataset.busy;
    if (event.persisted) {
      if (works) works.value = work;
      if (surahs && place.surah) surahs.value = String(place.surah);
      if (ayahs && place.ayah) ayahs.value = String(place.ayah);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest('input, select, textarea, dialog, [popover]')) return;
    const step = event.key === 'ArrowLeft' ? '[data-tx-prev]' : event.key === 'ArrowRight' ? '[data-tx-next]' : null;
    if (step) one<HTMLAnchorElement>(reader, `${step}[href]`)?.click();
  });
  if (!hasVersePages(work) && place.surah && ayahs) followAyahs(reader, place, ayahs);
  return place;
}

/** On a page with a whole surah: the ayah being read is the one the bar names and the arrows leave from. */
function followAyahs(reader: HTMLElement, place: Place, menu: HTMLSelectElement): void {
  const marks = many(reader, '.tb-anchor[id^="v"]').map((node) => ({ node, verse: Number(node.id.slice(1)) }));
  const [before, after] = [one<HTMLAnchorElement>(reader, '[data-tx-prev]'), one<HTMLAnchorElement>(reader, '[data-tx-next]')];
  const pages = [before?.getAttribute('href') ?? null, after?.getAttribute('href') ?? null];
  const starts = (reader.dataset.starts ?? '').split(',').filter(Boolean);
  const verses = [...new Set(marks.map((mark) => mark.verse))].sort((a, b) => a - b);
  let queued = false;
  const point = (link: HTMLAnchorElement | null, verse: number | undefined, page: string | null, word: string): void => {
    if (!link) return;
    const href = verse === undefined ? page : `#v${verse}`;
    if (href) link.setAttribute('href', href);
    else link.removeAttribute('href');
    if (verse !== undefined) link.setAttribute('aria-label', `${word}: ayah ${verse}`);
  };
  const update = (): void => {
    queued = false;
    const passed = marks.filter(({ node }) => node.getBoundingClientRect().top < 160);
    const verse = passed.length ? passed.reduce((last, mark) => (mark.node.getBoundingClientRect().top >= last.node.getBoundingClientRect().top ? mark : last)).verse : null;
    place.ayah = verse;
    if (!menu.matches(':focus')) menu.value = verse === null ? '' : String(verse);
    for (const link of many(reader, '.tx-ayahs a, .rd-map a')) {
      if (link.getAttribute('href') === `#v${verse}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    point(before, verses.findLast((item) => item < (verse ?? 0)), pages[0], 'Previous');
    point(after, verses.find((item) => item > (verse ?? 0)), pages[1], 'Next');
  };
  const queue = (): void => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);

  /* An ayah the commentary passes over: say so, and offer the nearest and the others. */
  const notice = one(reader, '[data-tx-notice]');
  const arrive = (): void => {
    const asked = wholeNumber(/^#v(\d{1,3})$/.exec(location.hash)?.[1]);
    if (!notice) return;
    notice.hidden = asked === null || verses.includes(asked) || starts.length > 0;
    if (asked === null || notice.hidden) { queue(); return; }
    const link = (href: string, text: string): HTMLAnchorElement => Object.assign(document.createElement('a'), { href, textContent: text });
    const near = verses.findLast((item) => item < asked) ?? verses[0];
    const line = document.createElement('p');
    line.textContent = `${reader.dataset.workName} has nothing on ${place.surah}:${asked}.`;
    const ways = document.createElement('p');
    if (near !== undefined) ways.appendChild(link(`#v${near}`, `Nearest: ${place.surah}:${near}`));
    ways.appendChild(link(readerHref('tabari', place.surah!, asked), `Read ${place.surah}:${asked} in al-Ṭabarī`));
    notice.replaceChildren(line, ways);
    menu.value = String(asked);
    place.ayah = asked;
    notice.scrollIntoView({ block: 'center' });
  };
  addEventListener('hashchange', arrive);
  arrive();
}

/* ── Copying ─────────────────────────────────────────────────────── */

function initShare(reader: HTMLElement): void {
  for (const button of many(reader, '[data-tx-share]')) {
    const label = button.querySelector('span');
    const said = label?.textContent ?? '';
    button.addEventListener('click', async () => {
      const link = `${location.origin}${location.pathname}?lang=${reader.dataset.lang}`;
      const ayah = many(reader, '[data-tx-ayah-text]').map((node) => node.textContent?.trim()).join('\n');
      const text = button.dataset.txShare === 'link' ? link : ayah;
      if (await shareText(text, reader.dataset.place ?? document.title)) flashCopied(button, { labelSelector: 'span', idleLabel: said });
    });
  }
}

export function initReader(): void {
  const reader = document.querySelector<HTMLElement>('[data-tx-reader]');
  const work = asWork(reader?.dataset.work);
  if (!reader || !work) return;
  initSettings(reader);
  initSide(reader);
  initNotes(reader);
  initShare(reader);
  const place = initPlace(reader, work);
  initSearch(reader, work, () => place.surah);
  remember(KEYS.last, JSON.stringify({ href: location.pathname, label: reader.dataset.place, work }));
}
