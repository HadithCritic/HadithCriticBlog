/* The general rules on a surah page, as one table under each verse: the rule,
   how the printed text is read, and who reads otherwise. The surah's rules are
   one file, fetched when they are first asked for. */
import { EVERYTHING, isFiltered, type Query } from './qiraat';
import { matchRule, printedWay, readersOfWay, type RuleGroup, type SurahRules } from './qiraat-rules';

const RULES_PAGE = '/projects/qiraat/rules/';

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, ...inside: Array<Node | string>): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.replaceChildren(...inside);
  return element;
}

/** Arabic words in a row, each kept whole. */
function arabic(words: string[]): HTMLElement {
  const line = make('p', 'qa-way__ar', ...words.flatMap((word, i) => [...(i ? [' '] : []), make('span', '', word)]));
  line.lang = 'ar';
  line.dir = 'rtl';
  return line;
}

function heading(scope: 'col' | 'row', ...inside: Array<Node | string>): HTMLElement {
  const cell = make('th', '', ...inside);
  cell.scope = scope;
  return cell;
}

/** One way of reading: its words, what it is called and who has it. */
function wayItem(words: string[], name: string, who: string, match: boolean): HTMLElement {
  return make(
    'div', match ? 'qa-way is-match' : 'qa-way',
    ...(words.length ? [arabic(words)] : []),
    make('p', 'qa-way__name', make('b', '', name), ' ', make('span', '', who)),
  );
}

function ruleRow([set, words, forms]: RuleGroup, data: SurahRules, query: Query): HTMLElement {
  const [id, noteKey, ways] = data.sets[set];
  const rule = data.rules[id];
  const hits = (isFiltered(query) && matchRule(data.sets[set], rule.chapter, query)) || [];
  const everyone = ways.map(([, who]) => who);
  const printed = printedWay(ways);
  const item = (i: number, shown: string[]): HTMLElement => wayItem(shown, rule.ways[ways[i][0]], readersOfWay(ways[i][1], everyone), hits.includes(i));

  const link = make('a', '', rule.name);
  link.href = `${RULES_PAGE}#${id}`;
  const note = noteKey && rule.notes?.[noteKey];
  const name = [link, ...(rule.when === 'stop' ? [make('small', '', 'When stopping')] : []), ...(note ? [make('small', '', note)] : [])];
  /* Where Ḥafṣ has another word, the words are those of the readers who have the place. */
  const own = printed < 0 ? words : [];
  const others = ways.flatMap((_, i) => (i === printed ? [] : [item(i, forms[i].length ? forms[i] : own)]));
  return make(
    'tr', '',
    heading('row', ...name),
    make('td', '', printed < 0 ? make('p', 'qa-way__name', make('span', '', 'Ḥafṣ has another word here.')) : item(printed, words)),
    make('td', '', ...others),
  );
}

function table(groups: RuleGroup[], data: SurahRules, query: Query, verse: string): HTMLElement {
  return make(
    'table', 'qa-table',
    make('caption', 'sr-only', `General rules in verse ${verse}`),
    make('thead', '', make('tr', '', heading('col', 'General rule'), heading('col', 'Printed text (Ḥafṣ)'), heading('col', 'Read otherwise'))),
    make('tbody', '', ...groups.map((group) => ruleRow(group, data, query))),
  );
}

const waiting = (text: string): HTMLElement => make('p', 'qa-rules__wait', text);

export interface PageRules {
  load: () => Promise<SurahRules>;
  /** The places a query keeps in each verse, by its number. */
  find: (data: SurahRules, query: Query) => Map<string, RuleGroup[]>;
  /** Draws a verse's rules into its card: those given, or all of them. */
  draw: (holder: HTMLElement, query: Query, groups?: RuleGroup[]) => Promise<void>;
}

export function initRules(surah: string): PageRules {
  let loading: Promise<SurahRules> | null = null;
  let loaded: SurahRules | null = null;
  const load = (): Promise<SurahRules> => {
    loading ??= fetch(`/projects/qiraat/data/rules/${surah}.json`).then(async (response) => {
      if (!response.ok) throw new Error(`The general rules answered ${response.status}.`);
      loaded = await response.json() as SurahRules;
      return loaded;
    }).catch((error: unknown) => {
      loading = null;
      throw error;
    });
    return loading;
  };

  const find = (data: SurahRules, query: Query): Map<string, RuleGroup[]> => {
    const kept = data.sets.map((set) => matchRule(set, data.rules[set[0]].chapter, query) !== null);
    return new Map(Object.entries(data.verses).map(([verse, groups]) => [verse, groups.filter(([set]) => kept[set])]));
  };

  const draw = async (holder: HTMLElement, query: Query, groups?: RuleGroup[]): Promise<void> => {
    const verse = holder.dataset.qaPlaces ?? '';
    const paint = (data: SurahRules): void => {
      holder.replaceChildren(table(groups ?? data.verses[verse] ?? [], data, query, verse));
    };
    /* Drawn at once where the file is here, so the page does not move twice. */
    if (loaded) { paint(loaded); return; }
    holder.replaceChildren(waiting('Loading the general rules.'));
    try {
      paint(await load());
    } catch (error) {
      console.error(error);
      holder.replaceChildren(waiting('The general rules could not be loaded. Check the connection and try again.'));
    }
  };

  return { load, find, draw };
}

/** A query with nothing chosen but the readers, to mark their ways in a verse's full list. */
export const readersOnly = ({ region, who, from }: Query): Query => ({ ...EVERYTHING, region, who, from });
