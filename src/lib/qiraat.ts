/* The working rules of the Qira'at Atlas: how a reading's witnesses are read,
   who holds what, and what a filter matches. No DOM and no file access, so the
   pages, the two page scripts and the tests all use the same rules. The
   witnesses of a reading are one string of 20 marks, a mark for each
   transmitter in SLOTS order (scripts/quran/build-qiraat-data.mjs). */
import { CENTERS, READERS, SLOTS, type CenterId, type Reader, type TierId } from '../data/quran/qiraat-readers.ts';

export interface Reading {
  id: string;
  tier: TierId;
  form: string;
  latin: string;
  who: string;
  /** Readers this form is reported from by someone other than their two transmitters. */
  outside?: string[];
  /** The attribution as worded in the catalog of al-Nashr. */
  by: string;
  note?: string;
  cite: { j: string; d: string; page: number };
  quote?: string;
}

export interface VariantWord {
  /** First and last word in the verse, counted from 1. */
  at: [number, number];
  /** Which reading the printed text has. */
  printed: number;
  note?: string;
  readings: Reading[];
}

export interface VariantVerse {
  v: number;
  text: string;
  words: VariantWord[];
}

export interface VariantSurah {
  surah: number;
  verses: VariantVerse[];
}

/* ── Marks ──────────────────────────────────────────────────────── */

export type Mark = '#' | '~' | '?' | '>' | '|' | '^' | '.';

/** How far a transmitter holds a form: said after the name, and in the key. */
export const MARKS: Record<Exclude<Mark, '.'>, { cell: 'full' | 'part' | 'state' | 'lone'; said: string }> = {
  '#': { cell: 'full', said: '' },
  '~': { cell: 'part', said: 'by some routes' },
  '>': { cell: 'state', said: 'in connection' },
  '|': { cell: 'state', said: 'in pause' },
  '^': { cell: 'state', said: 'when starting' },
  '?': { cell: 'lone', said: 'isolated report' },
};

export const PRINTED_SLOT = SLOTS.findIndex((slot) => slot.id === 'hafs');
if (PRINTED_SLOT < 0) throw new Error("Qira'at: Ḥafṣ, whose reading the printed text follows, is not among the transmitters.");

const markAt = (reading: { who: string }, slot: number): Mark => (reading.who[slot] ?? '.') as Mark;

/** The two columns of each reader, and the columns of each center. */
const slotsWhere = (test: (slot: (typeof SLOTS)[number]) => boolean): number[] =>
  SLOTS.flatMap((slot, i) => (test(slot) ? [i] : []));

/* ── Names ──────────────────────────────────────────────────────── */

export interface Holder {
  name: string;
  /** The reader, for a transmitter named alone; or how far the form is held. */
  aside?: string;
}

export interface HolderGroup {
  center: CenterId;
  name: string;
  holders: Holder[];
}

function holdersFrom(reader: Reader, reading: { who: string; outside?: string[] }): Holder[] {
  const own = slotsWhere((slot) => slot.reader.id === reader.id).map((i) => ({ slot: SLOTS[i], mark: markAt(reading, i) }));
  const held = own.filter(({ mark }) => mark !== '.');
  const others = reading.outside?.includes(reader.id) ? [{ name: reader.name, aside: 'by another transmitter' }] : [];
  if (!held.length) return others;
  const same = held.length === own.length && held.every(({ mark }) => mark === held[0].mark);
  const said = (mark: Mark): string => (mark === '.' ? '' : MARKS[mark].said);
  if (same) return [{ name: reader.name, ...(said(held[0].mark) ? { aside: said(held[0].mark) } : {}) }, ...others];
  return [
    ...held.map(({ slot, mark }) => ({ name: slot.name, aside: ['from ' + reader.name, said(mark)].filter(Boolean).join(', ') })),
    ...others,
  ];
}

/** A name that never breaks across lines. */
export const unbroken = (name: string): string => name.replaceAll(' ', '\u00a0');

/** Who holds a form, center by center, a reader named once where both transmitters agree. */
export function holdersOf(reading: { who: string; outside?: string[] }): HolderGroup[] {
  return CENTERS.map((center) => ({
    center: center.id,
    name: center.name,
    holders: READERS.filter((reader) => reader.center === center.id).flatMap((reader) => holdersFrom(reader, reading)),
  })).filter((group) => group.holders.length > 0);
}

/* ── Filters ────────────────────────────────────────────────────── */

export interface Query {
  /** A center, or '' for all five. */
  region: CenterId | '';
  /** A reader or a transmitter, or '' for everyone in the region. */
  who: string;
  tier: TierId | '';
  /** The transmitter the others are compared with. */
  from: string;
  /** Only forms nobody outside the choice holds. */
  alone: boolean;
}

export const EVERYTHING: Query = { region: '', who: '', tier: '', from: 'hafs', alone: false };

const CENTER_IDS = new Set<string>(CENTERS.map((center) => center.id));
const TIER_IDS = new Set<string>(['seven', 'ten', 'isolated', 'shadhdh', 'historical']);
const isSlot = (id: string): boolean => SLOTS.some((slot) => slot.id === id);
const isReader = (id: string): boolean => READERS.some((reader) => reader.id === id);

/** A query read from an address, with anything unknown dropped and a reader kept inside the region. */
export function readQuery(params: URLSearchParams): Query {
  const region = params.get('region') ?? '';
  const who = params.get('reader') ?? '';
  const tier = params.get('tier') ?? '';
  const from = params.get('from') ?? '';
  const query: Query = {
    region: CENTER_IDS.has(region) ? (region as CenterId) : '',
    who: isSlot(who) || isReader(who) ? who : '',
    tier: TIER_IDS.has(tier) ? (tier as TierId) : '',
    from: isSlot(from) ? from : EVERYTHING.from,
    alone: params.get('alone') === '1',
  };
  return query.who && query.region && centerOf(query.who) !== query.region ? { ...query, who: '' } : query;
}

/** Writes a query onto an address, leaving out whatever is at its default. */
export function writeQuery(params: URLSearchParams, query: Query): URLSearchParams {
  const next = new URLSearchParams(params);
  const set = (key: string, value: string, fallback: string): void => (value === fallback ? next.delete(key) : next.set(key, value));
  set('region', query.region, '');
  set('reader', query.who, '');
  set('tier', query.tier, '');
  set('from', query.from, EVERYTHING.from);
  set('alone', query.alone ? '1' : '', '');
  return next;
}

export const isFiltered = (query: Query): boolean => Boolean(query.region || query.who || query.tier || query.alone);

export function centerOf(id: string): CenterId | '' {
  return (READERS.find((reader) => reader.id === id) ?? SLOTS.find((slot) => slot.id === id)?.reader)?.center ?? '';
}

/** The columns a query picks: a transmitter's one, a reader's two, or a center's. None when nobody is picked. */
export function pickedSlots(query: Pick<Query, 'region' | 'who'>): number[] {
  if (query.who) return slotsWhere((slot) => slot.id === query.who || slot.reader.id === query.who);
  return query.region ? slotsWhere((slot) => slot.reader.center === query.region) : [];
}

/** "Warsh from Nāfiʿ", "Nāfiʿ", "a reader of Medina", or '' when nobody is picked. */
export function pickedName(query: Pick<Query, 'region' | 'who'>): string {
  const slot = SLOTS.find((s) => s.id === query.who);
  if (slot) return `${slot.name} from ${slot.reader.name}`;
  const reader = READERS.find((r) => r.id === query.who);
  if (reader) return reader.name;
  const center = CENTERS.find((c) => c.id === query.region);
  return center ? `a reader of ${center.name}` : '';
}

/** Whether a transmitter's hold on a form departs from the compared transmitter's. */
function departs(reading: Pick<Reading, 'who'>, slot: number, base: number): boolean {
  const mark = markAt(reading, slot);
  const compared = markAt(reading, base);
  return mark !== '.' && mark !== '?' && compared !== '#' && mark !== compared;
}

type ReadingLike = Pick<Reading, 'who' | 'tier' | 'outside'>;

function matchesReading(reading: ReadingLike, query: Query, picked: number[], base: number): boolean {
  const holds = slotsWhere(() => true).filter((slot) => !'.?'.includes(markAt(reading, slot)));
  if (query.tier === 'isolated') {
    const reported = reading.tier === 'isolated' || reading.who.includes('?');
    if (!reported) return false;
    if (!picked.length) return true;
    const readerIds = new Set(picked.map((slot) => SLOTS[slot].reader.id));
    const wholeReader = !isSlot(query.who);
    return picked.some((slot) => markAt(reading, slot) === '?') || (wholeReader && (reading.outside ?? []).some((id) => readerIds.has(id)));
  }
  if (query.tier && reading.tier !== query.tier) return false;
  if (query.alone) {
    const alone = picked.length ? holds.every((slot) => picked.includes(slot)) : new Set(holds.map((slot) => SLOTS[slot].reader.id)).size === 1;
    if (!holds.length || !alone) return false;
  }
  if (picked.length) return picked.some((slot) => departs(reading, slot, base));
  return markAt(reading, base) !== '#' && reading.tier !== 'isolated';
}

/** The forms of a word a query asks for, by position. Null when the word does not match at all. */
export function matchWord(word: { note?: string; readings: ReadingLike[] }, query: Query): number[] | null {
  if (!isFiltered(query)) return [];
  const picked = pickedSlots(query);
  const base = SLOTS.findIndex((slot) => slot.id === query.from);
  const hits = word.readings.flatMap((reading, i) => (matchesReading(reading, query, picked, base) ? [i] : []));
  if (hits.length) return hits;
  /* A pronunciation with no spelling of its own (Ḥamza's ishmām) is a difference that only the note records. */
  const unspelled = word.note && !query.tier && !query.alone && picked.some((slot) => word.readings.every((reading) => markAt(reading, slot) === '.'));
  return unspelled ? [] : null;
}

/** The form a reader or transmitter has at a word: its position, or null where it is divided or has none written. */
export function formHeldBy(word: { readings: Array<Pick<Reading, 'who'>> }, slots: number[]): number | null {
  const held = word.readings.flatMap((reading, i) => (slots.some((slot) => !'.?'.includes(markAt(reading, slot))) ? [i] : []));
  return held.length === 1 && slots.every((slot) => markAt(word.readings[held[0]], slot) === '#') ? held[0] : null;
}

/* ── Places ─────────────────────────────────────────────────────── */

export interface Place {
  surah: number;
  verse?: number;
}

/* Transliteration is folded on both sides, so "baqara" finds al-Baqara. */
const fold = (text: string): string => text.normalize('NFD').replace(/[̀-ͯʿʾ'’‘`-]/g, '').toLowerCase().trim();

/** Reads "2:125", "2" or a surah's name. Null when it names nothing. */
export function readPlace(text: string, names: Array<{ n: number; latin: string }>): Place | null {
  const numbers = text.trim().match(/^(\d{1,3})(?:\s*[:.]\s*(\d{1,3}))?$/);
  if (numbers) {
    const surah = Number(numbers[1]);
    if (surah < 1 || surah > 114) return null;
    return numbers[2] ? { surah, verse: Number(numbers[2]) } : { surah };
  }
  const wanted = fold(text);
  if (!wanted) return null;
  const bare = (name: string): string => fold(name).replace(/^(al|an|ar|as|ash|at|ad|adh|az)(?=[a-z]{3})/, '');
  const found = names.find(({ latin }) => fold(latin) === wanted || bare(latin) === wanted) ?? names.find(({ latin }) => fold(latin).includes(wanted));
  return found ? { surah: found.n } : null;
}

/* ── Counts ─────────────────────────────────────────────────────── */

export const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** What a filtered page shows, in one sentence. */
export function describeMatches(query: Query, words: number, verses: number, where: string): string {
  const baseSlot = SLOTS.find((slot) => slot.id === query.from) ?? SLOTS[PRINTED_SLOT];
  const count = words ? `${plural(words, 'word')} in ${plural(verses, 'verse')}${where}` : `No word${where}`;
  const who = pickedName(query);
  if (who && query.who && query.who === query.from) return `${baseSlot.name} is the reading being compared with. Choose another to see where they differ.`;
  const kind = { seven: ', in a form held among the Seven', ten: ', in a form only the Three hold', isolated: '', shadhdh: '', historical: '', '': '' }[query.tier];
  const sole = query.alone ? (who ? ', in a form no one else holds' : '') : '';
  if (query.tier === 'isolated') return `${count} with an isolated report${who ? ` from ${who}` : ''}.`;
  if (who) return `${count} where ${who} differs from ${baseSlot.name}${kind}${sole}.`;
  if (query.alone) return `${count} with a form only one reader holds${kind}.`;
  if (query.tier === 'seven') return `${count} where one of the Seven differs from ${baseSlot.name}.`;
  if (query.tier === 'ten') return `${count} with a form that only the Three hold.`;
  return `${count} where the ten readings differ.`;
}
