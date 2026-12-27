/* A surah page of the Atlas. Each verse is a card. The filter decides which
   cards stand and what is in them: the words that differ, the general rules, or
   both. The menus and the two arrows move between the cards, and the verse menu
   follows the reader down the page. The page lists every word before this runs. */
import { centerOf, describeMatches, describeRules, EVERYTHING, pickedName, pickedSlots, surahHref, writeQuery, type Query } from './qiraat';
import { initControls } from './qiraat-controls';
import type { RuleGroup, SurahRules } from './qiraat-rules';
import { initRules, readersOnly, type PageRules } from './qiraat-rules-page';
import { readWords, showAllWords, showWords, type WordNode } from './qiraat-words-page';

interface Card {
  v: number;
  element: HTMLElement;
  words: WordNode[];
  /** The part of the card that lists the words. */
  list: HTMLElement | null;
  holder: HTMLElement | null;
  toggle: HTMLButtonElement | null;
  /** The rules to draw when the card comes near the screen. Null when there are none waiting. */
  waiting: RuleGroup[] | null;
}

/* How far outside the screen a card's rules are drawn. */
const NEAR = '900px';

function readCard(element: HTMLElement): Card {
  return {
    v: Number(element.dataset.verse),
    element,
    words: readWords(element),
    list: element.querySelector<HTMLElement>('.qa-card__words'),
    holder: element.querySelector<HTMLElement>('[data-qa-places]'),
    toggle: element.querySelector<HTMLButtonElement>('[data-qa-toggle]'),
    waiting: null,
  };
}

function openRules(card: Card, open: boolean): void {
  if (card.holder) card.holder.hidden = !open;
  card.toggle?.setAttribute('aria-expanded', String(open));
}

interface Places {
  /** Reads the place again, after the page has moved. */
  follow: () => void;
  /** Sets the place to a card that was just gone to. */
  settle: (card: Card) => void;
  here: () => Card | undefined;
}

/** The surah and verse menus, the arrows and the reader's place in the page. */
function initPlaces(page: HTMLElement, shown: () => Card[], go: (v: number) => void): Places {
  const bar = page.querySelector<HTMLElement>('[data-qa-dock]');
  const surah = page.querySelector('[data-qa-surah-pick]') as HTMLSelectElement | null;
  const verse = page.querySelector('[data-qa-verse-pick]') as HTMLSelectElement | null;
  const steps = [...page.querySelectorAll<HTMLButtonElement>('[data-qa-step]')];
  let at = -1;
  let settledAt = -1;

  const put = (index: number): void => {
    const cards = shown();
    at = index;
    if (verse) verse.value = index < 0 ? '' : String(cards[index].v);
    for (const button of steps) button.disabled = !cards[index + Number(button.dataset.qaStep)];
  };
  /** The last card whose top has passed under the bar. */
  const indexHere = (): number => {
    const line = (bar?.getBoundingClientRect().bottom ?? 0) + 40;
    const cards = shown();
    let [low, high] = [0, cards.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (cards[middle].element.getBoundingClientRect().top <= line) low = middle + 1;
      else high = middle;
    }
    return low - 1;
  };
  const follow = (): void => { settledAt = -1; put(indexHere()); };
  /* The last cards of a page cannot reach the bar, so a card gone to keeps the place until the page moves. */
  const settle = (card: Card): void => { put(shown().indexOf(card)); settledAt = window.scrollY; };

  let ticking = false;
  const onScroll = (): void => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (settledAt < 0 || Math.abs(window.scrollY - settledAt) > 2) follow();
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  surah?.addEventListener('change', () => location.assign(surahHref(Number(surah.value)) + location.search));
  verse?.addEventListener('change', () => { if (verse.value) go(Number(verse.value)); else put(at); });
  for (const button of steps) {
    button.addEventListener('click', () => {
      const card = shown()[at + Number(button.dataset.qaStep)];
      if (card) go(card.v);
    });
  }
  /* A page brought back by the Back button would keep the menu on the surah that was left for. */
  window.addEventListener('pageshow', () => { if (surah) surah.value = page.dataset.qaSurah ?? ''; });
  return { follow, settle, here: () => shown()[at] };
}

/** The name of the rule or the chapter of rules a query asks for. */
function ruleName(page: HTMLElement, rule: string): string {
  const option = rule ? page.querySelector<HTMLElement>(`[data-qa-rule] option[value="${CSS.escape(rule)}"]`) : null;
  if (!option) return '';
  return rule.startsWith('chapter-') ? option.closest('optgroup')?.getAttribute('label') ?? '' : option.textContent ?? '';
}

interface Shown {
  words: number;
  wordVerses: number;
  places: number;
  ruleVerses: number;
}

export function initSurahPage(root: ParentNode): void {
  const page = root.querySelector<HTMLElement>('[data-qa-surah]');
  if (!page || page.dataset.ready) return;
  page.dataset.ready = '1';
  const status = page.querySelector<HTMLElement>('[data-qa-status]');
  const text = page.querySelector<HTMLElement>('[data-qa-text]');
  const empty = page.querySelector<HTMLElement>('[data-qa-empty]');
  const carried = [...page.querySelectorAll<HTMLAnchorElement>('[data-qa-carry], [data-qa-elsewhere]')];
  const cards = [...page.querySelectorAll<HTMLElement>('[data-verse]')].map(readCard);
  const byVerse = new Map(cards.map((card) => [card.v, card]));
  const hasWords = cards.some((card) => card.words.length > 0);
  const rules: PageRules = initRules(page.dataset.qaSurah ?? '');
  let query: Query = EVERYTHING;
  let shown = cards.filter((card) => !card.element.hidden);
  /** A verse asked for by its number: it stands whatever the filter says. */
  let asked: number | null = null;
  let turn = 0;

  const drawWaiting = (card: Card): void => {
    if (!card.holder || !card.waiting) return;
    void rules.draw(card.holder, query, card.waiting);
    card.waiting = null;
  };
  const near = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const card = entry.isIntersecting ? byVerse.get(Number((entry.target as HTMLElement).dataset.verse)) : undefined;
      if (card) drawWaiting(card);
    }
  }, { rootMargin: NEAR });

  const places = initPlaces(page, () => shown, (v) => {
    history.replaceState(history.state, '', `#v${v}`);
    void arrive();
  });

  /** Opens all the rules of one verse, whatever the filter says. */
  const openAll = (card: Card): void => {
    if (!card.holder) return;
    card.waiting = null;
    openRules(card, true);
    void rules.draw(card.holder, readersOnly(query));
  };

  const showCards = (found: Map<string, RuleGroup[]> | null): Shown => {
    const slots = pickedSlots(query);
    const listed = query.view !== 'rules';
    const total: Shown = { words: 0, wordVerses: 0, places: 0, ruleVerses: 0 };
    near.disconnect();
    for (const card of cards) {
      const left = showWords(card.words, { ...query, rule: '' }, slots, listed);
      const words = listed ? left : 0;
      const groups = found?.get(String(card.v)) ?? [];
      const wanted = words > 0 || groups.length > 0;
      card.element.hidden = !wanted && card.v !== asked;
      if (card.list) card.list.hidden = !words;
      card.waiting = groups.length ? groups : null;
      openRules(card, groups.length > 0);
      if (words) { total.words += words; total.wordVerses += 1; }
      if (groups.length) {
        total.places += groups.reduce((sum, group) => sum + group[3], 0);
        total.ruleVerses += 1;
        near.observe(card.element);
      }
      if (!wanted && card.v === asked) {
        showAllWords(card.words);
        if (card.list) card.list.hidden = !listed;
        if (!card.words.length || query.view) openAll(card);
      }
    }
    return total;
  };

  const say = (total: Shown): void => {
    const lines = [
      ...(query.view === 'rules' ? [] : [describeMatches(query, total.words, total.wordVerses, '')]),
      ...(query.view ? [describeRules(query, total.places, total.ruleVerses, ruleName(page, query.rule))] : []),
    ];
    if (status) status.textContent = lines.join(' ');
    if (text) {
      text.hidden = !query.who || !hasWords;
      text.textContent = text.hidden ? '' : `The verses are set in the forms of ${pickedName(query)}. A dotted word has more than one form in this reading, or a pronunciation with no spelling of its own.`;
    }
    if (empty) empty.hidden = total.words + total.places > 0;
  };

  /**
   * Goes to a card at once, or to one word of it where the word would be off the
   * screen with the card at the top. The cards just above are drawn first, so they
   * do not push it down after.
   */
  const toCard = (card: Card, word: HTMLElement | null = null): void => {
    const index = shown.indexOf(card);
    for (const neighbor of shown.slice(Math.max(0, index - 3), index + 2)) drawWaiting(neighbor);
    card.element.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (word && word.getBoundingClientRect().bottom > window.innerHeight) word.scrollIntoView({ behavior: 'instant', block: 'start' });
    places.settle(card);
  };

  const apply = async (chosen: Query): Promise<void> => {
    /* A surah in which the ten have the same words has only rules to show. */
    query = hasWords ? chosen : { ...chosen, view: 'rules', type: '', rasm: '' };
    turn += 1;
    const mine = turn;
    let data: SurahRules | null = null;
    if (query.view) {
      try {
        if (status) status.textContent = 'Loading the general rules.';
        data = await rules.load();
      } catch (error) {
        console.error(error);
        if (status && mine === turn) status.textContent = 'The general rules could not be loaded. Check the connection and choose again.';
        return;
      }
      if (mine !== turn) return;
    }
    const reading = places.here();
    const before = shown;
    page.dataset.view = query.view || 'words';
    page.dataset.center = query.who ? centerOf(query.who) : query.region;
    say(showCards(data && rules.find(data, query)));
    shown = cards.filter((card) => !card.element.hidden);
    for (const link of carried) {
      const url = new URL(link.href);
      url.search = writeQuery(new URLSearchParams(), chosen).toString();
      link.href = url.href;
    }
    /* Where cards above have come or gone, stay with the verse that was being read. */
    const same = before.length === shown.length && before.every((card, i) => card === shown[i]);
    const next = reading && !same ? shown.find((card) => card.v >= reading.v) ?? shown.at(-1) : undefined;
    if (next) toCard(next);
    else places.follow();
  };

  /** Goes to the verse or word named in the address. */
  async function arrive(): Promise<void> {
    const [, v] = location.hash.match(/^#v(\d+)(?:-\d+|-w\d+(?:-\d+)?)?$/) ?? [];
    const card = byVerse.get(Number(v));
    if (!card) return;
    asked = card.v;
    if (card.element.hidden) await apply(query);
    const target = document.getElementById(location.hash.slice(1))?.closest<HTMLElement>('[data-word]') ?? null;
    for (const other of cards) {
      other.element.classList.toggle('is-asked', other === card);
      for (const word of other.words) word.element.classList.toggle('is-asked', word.element === target);
    }
    toCard(card, target && !target.hidden ? target : null);
  }

  for (const card of cards) {
    if (!card.toggle) continue;
    card.toggle.hidden = false;
    card.toggle.addEventListener('click', () => {
      if (card.toggle?.getAttribute('aria-expanded') === 'true') openRules(card, false);
      else openAll(card);
    });
  }

  const controls = initControls(page, (chosen) => { asked = null; void apply(chosen); });
  if (!controls) return;
  window.addEventListener('hashchange', () => { void arrive(); });
  void apply(controls.query()).then(arrive);
}
