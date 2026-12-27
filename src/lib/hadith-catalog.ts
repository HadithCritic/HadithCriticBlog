/* How the hadith library on /projects/hadith/ is filtered and arranged. The
   page renders its first view with these rules and the browser applies the
   same ones, so this file imports nothing that reads from disk. */

export type Arrange = 'kind' | 'date' | 'region';
export type Order = 'earliest' | 'latest';

export interface CatalogItem {
  slug: string;
  kind: string;
  region: string;
  died: number;
  /** The type of a general collection; empty for the other kinds. */
  form: string;
  /** Title, compiler and city, folded for searching. */
  search: string;
}

export interface CatalogState {
  arrange: Arrange;
  order: Order;
  kind: string[];
  region: string[];
  century: string[];
  form: string[];
  q: string;
}

export interface CatalogGroup<T> {
  id: string;
  title: string;
  items: T[];
}

/** The kinds, the general collections first. */
export const KIND_ORDER = ['general-collections', 'single-subject-works', 'short-treatises', 'hadith-notebooks'];
export const KIND_TITLES: Record<string, string> = {
  'general-collections': 'General Collections',
  'single-subject-works': 'Single-Subject Works',
  'short-treatises': 'Short Treatises',
  'hadith-notebooks': 'Hadith Notebooks',
};

export const FORM_TITLES: Record<string, string> = {
  musnad: 'Musnad',
  musannaf: 'Muṣannaf',
  sunan: 'Sunan and ṣaḥīḥ',
  muwatta: 'Muwaṭṭaʾ',
  jami: 'Jāmiʿ and āthār',
  mujam: 'Muʿjam',
};

/** The lands, west to east, each with the regions it holds. */
export const AREAS: { id: string; title: string; regions: string[] }[] = [
  { id: 'andalus', title: 'al-Andalus', regions: ['andalus'] },
  { id: 'maghrib', title: 'Maghrib', regions: ['maghrib'] },
  { id: 'egypt', title: 'Egypt', regions: ['egypt'] },
  { id: 'levant', title: 'Levant', regions: ['palestine', 'damascus'] },
  { id: 'hijaz', title: 'Hijaz', regions: ['medina', 'mecca'] },
  { id: 'yemen', title: 'Yemen', regions: ['yemen'] },
  { id: 'jazira', title: 'Jazira', regions: ['jazira'] },
  { id: 'iraq', title: 'Iraq', regions: ['kufa', 'basra', 'wasit', 'baghdad'] },
  { id: 'persia', title: 'Persia', regions: ['jibal'] },
  { id: 'khorasan', title: 'Khorasan', regions: ['nishapur', 'merv'] },
  { id: 'transoxiana', title: 'Transoxiana', regions: ['bukhara'] },
];

const FORMS: [RegExp, string][] = [
  [/^musannaf-/, 'musannaf'],
  [/^musnad-/, 'musnad'],
  [/^muwatta-/, 'muwatta'],
  [/^(al-athar-|al-jami-|jami-mamar)/, 'jami'],
  [/mujam/, 'mujam'],
  [/(sunan|sahih|marasil|muntaqa|tirmidhi)/, 'sunan'],
];

export const formOf = (slug: string, kind: string): string =>
  (kind === 'general-collections' ? FORMS.find(([pattern]) => pattern.test(slug))?.[1] ?? '' : '');

/** The Hijri century of a year: 101 to 200 is the 2nd. */
export const centuryOf = (year: number): number => Math.ceil(year / 100);

export const ordinal = (n: number): string => `${n}${['th', 'st', 'nd', 'rd'][n % 10 < 4 && Math.floor(n / 10) !== 1 ? n % 10 : 0]}`;

/** Lowercase, without diacritics, ʿayn or hamza, so "sahih" finds "Ṣaḥīḥ". */
export const fold = (value: string): string =>
  value.normalize('NFD').replace(/[\p{M}ʿʾ’']/gu, '').toLowerCase().trim();

const LISTS = ['kind', 'region', 'century', 'form'] as const;

export function readState(query: string): CatalogState {
  const params = new URLSearchParams(query);
  const list = (name: string) => params.get(name)?.split(',').filter(Boolean) ?? [];
  const arrange = params.get('arrange');
  return {
    arrange: arrange === 'date' || arrange === 'region' ? arrange : 'kind',
    order: params.get('order') === 'latest' ? 'latest' : 'earliest',
    kind: list('kind'),
    region: list('region'),
    century: list('century'),
    form: list('form'),
    q: params.get('q') ?? '',
  };
}

export function writeState(state: CatalogState): string {
  const params = new URLSearchParams();
  if (state.arrange !== 'kind') params.set('arrange', state.arrange);
  if (state.order !== 'earliest') params.set('order', state.order);
  for (const name of LISTS) if (state[name].length) params.set(name, state[name].join(','));
  if (state.q) params.set('q', state.q);
  return params.toString().replaceAll('%2C', ',');
}

export const isFiltered = (state: CatalogState): boolean =>
  Boolean(state.q) || LISTS.some((name) => state[name].length > 0);

export function matches(item: CatalogItem, state: CatalogState): boolean {
  const values = { kind: item.kind, region: item.region, century: String(centuryOf(item.died)), form: item.form };
  return LISTS.every((name) => !state[name].length || state[name].includes(values[name]))
    && item.search.includes(fold(state.q));
}

export function groupTexts<T extends CatalogItem>(items: T[], arrange: Arrange, order: Order): CatalogGroup<T>[] {
  const way = order === 'latest' ? -1 : 1;
  const sorted = [...items].sort((a, b) => way * (a.died - b.died));
  const group = (id: string, title: string, belongs: (item: T) => boolean) => ({ id, title, items: sorted.filter(belongs) });

  let groups: CatalogGroup<T>[];
  if (arrange === 'date') {
    const centuries = [...new Set(sorted.map((item) => centuryOf(item.died)))];
    groups = centuries.map((n) => group(`century-${n}`, `${ordinal(n)} century AH`, (item) => centuryOf(item.died) === n));
  } else if (arrange === 'region') {
    groups = AREAS.map((area) => group(`area-${area.id}`, area.title, (item) => area.regions.includes(item.region)));
  } else {
    groups = KIND_ORDER.map((kind) => group(kind, KIND_TITLES[kind], (item) => item.kind === kind));
  }
  return groups.filter((entry) => entry.items.length > 0);
}
