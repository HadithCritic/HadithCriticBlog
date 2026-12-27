/* The controls over a hadith text (components/hadith/TextBar.astro): the
   language it is read in, its chains shown or put away, and its list of
   chapters on a narrow screen. Both choices are kept in this browser and hold
   for every text. On a page that holds all its chapters, the list marks the one
   being read. */

const VIEW_KEY = 'hc-hadith-view';
const CHAINS_KEY = 'hc-hadith-chains';
const VIEWS = new Set(['both', 'en', 'ar']);

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; /* Storage is blocked; the page keeps its defaults. */
  }
}

function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch { /* Storage is blocked; the choice holds for this page. */ }
}

/** Run a change of layout without losing the passage at the top of the window. */
function holdingPlace(reader: HTMLElement, top: number, change: () => void): void {
  const passage = [...reader.querySelectorAll<HTMLElement>('.ht-rec')].find((item) => item.getBoundingClientRect().bottom > top);
  const before = passage?.getBoundingClientRect().top ?? 0;
  change();
  if (passage && before < top) window.scrollBy({ top: passage.getBoundingClientRect().top - before, behavior: 'instant' });
}

function initView(reader: HTMLElement, bar: HTMLElement): void {
  const radios = [...bar.querySelectorAll<HTMLInputElement>('input[name="ht-view"]')];
  const chains = bar.querySelector<HTMLButtonElement>('[data-ht-chains]');
  const barFoot = () => bar.getBoundingClientRect().bottom;

  const saved = read(VIEW_KEY);
  const view = saved && VIEWS.has(saved) ? saved : 'both';
  reader.dataset.view = view;
  for (const radio of radios) {
    radio.checked = radio.value === view;
    radio.addEventListener('change', () => {
      holdingPlace(reader, barFoot(), () => { reader.dataset.view = radio.value; });
      save(VIEW_KEY, radio.value);
    });
  }

  if (!chains) return;
  const showChains = (shown: boolean): void => {
    reader.dataset.chains = shown ? 'on' : 'off';
    chains.setAttribute('aria-pressed', String(shown));
  };
  showChains(read(CHAINS_KEY) !== 'off');
  chains.addEventListener('click', () => {
    const shown = chains.getAttribute('aria-pressed') !== 'true';
    holdingPlace(reader, barFoot(), () => showChains(shown));
    save(CHAINS_KEY, shown ? 'on' : 'off');
  });
}

function initRail(reader: HTMLElement, bar: HTMLElement): void {
  const rail = reader.querySelector<HTMLElement>('[data-ht-rail]');
  const menu = bar.querySelector<HTMLButtonElement>('[data-ht-menu]');
  if (!rail || !menu) return;

  const open = (shown: boolean): void => {
    rail.classList.toggle('is-open', shown);
    menu.setAttribute('aria-expanded', String(shown));
  };
  rail.classList.add('has-menu');
  menu.addEventListener('click', () => {
    open(!rail.classList.contains('is-open'));
    if (rail.classList.contains('is-open')) rail.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  });
  rail.addEventListener('click', (event) => { if ((event.target as Element).closest('a')) open(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !rail.classList.contains('is-open')) return;
    open(false);
    menu.focus();
  });

  const list = rail.querySelector<HTMLElement>('ol');
  const showCurrent = (link: HTMLElement): void => {
    if (!list) return;
    const place = link.offsetTop - list.offsetTop;
    if (place < list.scrollTop || place > list.scrollTop + list.clientHeight - link.offsetHeight) {
      list.scrollTop = place - list.clientHeight / 3;
    }
  };
  const here = rail.querySelector<HTMLElement>('[aria-current="page"]');
  if (here) {
    showCurrent(here);
    return;
  }

  const links = new Map([...rail.querySelectorAll<HTMLAnchorElement>('a')].map((link) => [link.hash.slice(1), link]));
  const chapters = [...reader.querySelectorAll<HTMLElement>('[data-ht-chapter]')];
  const mark = (): void => {
    const line = bar.getBoundingClientRect().bottom + 80;
    const current = chapters.findLast((chapter) => chapter.getBoundingClientRect().top <= line) ?? chapters[0];
    for (const [id, link] of links) {
      if (id !== current?.id) link.removeAttribute('aria-current');
      else if (!link.hasAttribute('aria-current')) {
        link.setAttribute('aria-current', 'location');
        showCurrent(link);
      }
    }
  };
  let waiting = false;
  window.addEventListener('scroll', () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; mark(); });
  }, { passive: true });
  mark();
}

export function initHadithReader(root: ParentNode = document): void {
  const reader = root.querySelector<HTMLElement>('[data-ht-reader]');
  const bar = reader?.querySelector<HTMLElement>('[data-ht-bar]');
  if (!reader || !bar) return;
  bar.hidden = false;
  initView(reader, bar);
  initRail(reader, bar);
}
