/* The browser side of the hadith library's filters: reads the controls and the
   address, then moves the server-rendered cards into the matching shelves. */
import {
  groupTexts, isFiltered, matches, readState, writeState,
  type CatalogGroup, type CatalogItem, type CatalogState,
} from './hadith-catalog';

interface Card extends CatalogItem {
  element: HTMLLIElement;
  reports: number;
}

const MAJOR = 'general-collections';

const count = (n: number, one: string): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : `${one}s`}`;
const summary = (cards: Card[]): string =>
  `${count(cards.length, 'text')}, ${count(cards.reduce((sum, card) => sum + card.reports, 0), 'report')}`;

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

/* appendChild rather than append: the Worker types declare another `append`
   on Element, for HTMLRewriter. */
function add(parent: Node, ...children: Node[]): void {
  for (const child of children) parent.appendChild(child);
}

function list(cards: Card[], size: 'major' | 'minor'): HTMLOListElement {
  const element = make('ol', `hd-cards hd-cards--${size}`);
  add(element, ...cards.map((card) => card.element));
  return element;
}

/** A shelf: its heading, the general collections, then the shorter works. */
function shelf(group: CatalogGroup<Card>, about: string): HTMLElement {
  const section = make('section', 'hd-kind');
  section.id = group.id;
  const title = make('h3', '', group.title);
  title.id = `${group.id}-title`;
  section.setAttribute('aria-labelledby', title.id);
  const head = make('div', 'hd-kind__head');
  add(head, title, make('p', '', about));
  add(section, head);

  const major = group.items.filter((card) => card.kind === MAJOR);
  const minor = group.items.filter((card) => card.kind !== MAJOR);
  if (major.length) add(section, list(major, 'major'));
  if (major.length && minor.length) add(section, make('h4', 'hd-kind__sub', 'Shorter works and notebooks'));
  if (minor.length) add(section, list(minor, 'minor'));
  return section;
}

export function initCatalog(root: Document): void {
  const catalog = root.querySelector<HTMLElement>('.hd-catalog');
  const tools = catalog?.querySelector<HTMLElement>('.hd-tools');
  const shelves = catalog?.querySelector<HTMLElement>('.hd-shelves');
  if (!catalog || !tools || !shelves) return;

  const cards: Card[] = [...shelves.querySelectorAll<HTMLLIElement>('.hd-cards > li')].map((element) => {
    const { slug = '', kind = '', region = '', died, form = '', reports, search = '' } = element.dataset;
    return { element, slug, kind, region, form, search, died: Number(died), reports: Number(reports) };
  });
  const about = new Map([...shelves.querySelectorAll<HTMLElement>('[data-about]')].map((section) => [section.id, section.dataset.about ?? '']));

  const chips = [...tools.querySelectorAll<HTMLButtonElement>('[data-facet]')];
  const radios = [...tools.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const search = tools.querySelector<HTMLInputElement>('input[type="search"]')!;
  const filters = tools.querySelector<HTMLDetailsElement>('.hd-filters')!;
  const status = tools.querySelector<HTMLElement>('[data-status]')!;
  const clear = tools.querySelector<HTMLButtonElement>('[data-clear]')!;
  const empty = catalog.querySelector<HTMLElement>('[data-empty]')!;

  let state: CatalogState = readState(location.search);

  const showControls = () => {
    for (const chip of chips) {
      const facet = chip.dataset.facet as 'kind' | 'region' | 'century' | 'form';
      chip.setAttribute('aria-pressed', String(state[facet].includes(chip.dataset.value!)));
    }
    for (const radio of radios) radio.checked = radio.value === state[radio.name as 'arrange' | 'order'];
    if (search.value !== state.q) search.value = state.q;
  };

  const render = () => {
    const shown = cards.filter((card) => matches(card, state));
    const groups = groupTexts(shown, state.arrange, state.order);
    shelves.replaceChildren(...groups.map((group) => shelf(group, state.arrange === 'kind' ? about.get(group.id) ?? '' : summary(group.items))));
    status.textContent = summary(shown);
    clear.hidden = !isFiltered(state);
    empty.hidden = shown.length > 0;
  };

  const update = (change: Partial<CatalogState>) => {
    state = { ...state, ...change };
    showControls();
    render();
    const query = writeState(state);
    history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
  };

  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const facet = chip.dataset.facet as 'kind' | 'region' | 'century' | 'form';
      const value = chip.dataset.value!;
      update({ [facet]: state[facet].includes(value) ? state[facet].filter((item) => item !== value) : [...state[facet], value] });
    });
  }
  for (const radio of radios) radio.addEventListener('change', () => update({ [radio.name]: radio.value }));
  search.addEventListener('input', () => update({ q: search.value }));
  clear.addEventListener('click', () => update({ kind: [], region: [], century: [], form: [], q: '' }));

  tools.hidden = false;
  filters.open = isFiltered(state);
  showControls();
  if (writeState(state)) render();
}
