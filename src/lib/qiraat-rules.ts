/* The general rules of recitation in the Qira'at Atlas: how a verse's places
   are gathered under their rules, and how the readers of each way are named.
   No DOM and no file access, so the pages, the page script and the tests share
   it. The files are described in scripts/quran/build-qiraat-rules.mjs. */
import { READERS, SLOTS, type TierId } from '../data/quran/qiraat-readers.ts';
import { holdersOf, MARKS, matchWord, PRINTED_SLOT, unbroken, type Query } from './qiraat.ts';

/** A rule, 0 or what sets the place apart, and who has each way. */
export type RuleSet = [rule: string, note: string | 0, ways: Array<[way: string, who: string]>];
/** Forms are in the order of the set's ways, 0 where the word is as printed. */
export type RulePlace = [set: number, from: number, to: number, forms?: Array<string | 0> | 0, heard?: string];

export interface RuleVerse {
  v: number;
  /** The verse, where the Atlas lists no word of it. */
  text?: string;
  places: RulePlace[];
}

export interface RuleSurah {
  surah: number;
  sets: RuleSet[];
  verses: RuleVerse[];
}

/** The places of a verse in which one rule divides the readers in one way, and how many they are. */
export type RuleGroup = [set: number, words: string[], forms: string[][], places: number];

/** What the rules are called, for the rules a surah has. */
export type RuleNames = Record<string, { name: string; chapter: string; when?: 'stop'; ways: Record<string, string>; notes?: Record<string, string> }>;

/** A surah's rules as a page fetches them. */
export interface SurahRules {
  /** In the order of the chapters. */
  rules: RuleNames;
  sets: RuleSet[];
  verses: Record<string, RuleGroup[]>;
}

const once = (words: string[]): string[] => [...new Set(words)];

/**
 * Gathers a verse's places under their rules, in the order given. A word that
 * comes twice with the same reading is written once.
 */
export function groupPlaces(places: RulePlace[], sets: RuleSet[], text: string, order: string[]): RuleGroup[] {
  const tokens = text.split(' ');
  const bySet = new Map<number, RulePlace[]>();
  for (const place of places) bySet.set(place[0], [...(bySet.get(place[0]) ?? []), place]);
  const rank = (set: number): number => order.indexOf(sets[set][0]);
  return [...bySet].sort(([a], [b]) => rank(a) - rank(b)).map(([set, held]): RuleGroup => [
    set,
    once(held.map(([, from, to, , heard]) => heard ?? tokens.slice(from - 1, to).join(' '))),
    sets[set][2].map((_, way) => once(held.flatMap(([, , , forms]) => (forms && forms[way] ? [forms[way]] : [])))),
    held.length,
  ]);
}

/* ── Filters ────────────────────────────────────────────────────── */

const SEVEN = new Set(READERS.filter((reader) => reader.tier === 'seven').map((reader) => reader.id));

/** The tier of a way of reading, from who has it: one of the Seven, only the Three, or only an isolated report. */
function tierOf(who: string): TierId {
  const held = [...who].flatMap((mark, slot) => ('.?'.includes(mark) ? [] : [SLOTS[slot].reader.id]));
  if (!held.length) return 'isolated';
  return held.some((reader) => SEVEN.has(reader)) ? 'seven' : 'ten';
}

/**
 * The ways of a rule that a query asks for, by position: the same questions the
 * filter asks of a word's forms. Null when the rule does not answer them. The
 * rules change only the sound, so they step aside for any other type. A way the
 * compared transmitter has by some routes is one of that transmitter's own, so
 * having it is no difference: without this, everyone would differ from Ḥafṣ at
 * each slight pause that some routes give Ḥafṣ.
 */
export function matchRule([rule, , ways]: RuleSet, chapter: string, query: Query): number[] | null {
  if (query.rule && query.rule !== rule && query.rule !== `chapter-${chapter}`) return null;
  if (query.rasm || (query.type && query.type !== 'sound')) return null;
  const base = SLOTS.findIndex((slot) => slot.id === query.from);
  const readings = ways.map(([, who]) => ({
    who: who[base] === '~' ? `${who.slice(0, base)}#${who.slice(base + 1)}` : who,
    tier: tierOf(who),
  }));
  return matchWord({ readings }, { ...query, type: '', rule: '' });
}

/**
 * The way the printed text is read, by position: the one Ḥafṣ has outright, or
 * the first Ḥafṣ has at all. -1 where Ḥafṣ has another word.
 */
export function printedWay(ways: RuleSet[2]): number {
  const outright = ways.findIndex(([, who]) => who[PRINTED_SLOT] === '#');
  return outright >= 0 ? outright : ways.findIndex(([, who]) => who[PRINTED_SLOT] !== '.');
}

/* ── Names ──────────────────────────────────────────────────────── */

/* Where a way is held in full by this many, its readers are "the others". */
const MANY = 11;

/**
 * Whether a way can be said to be "the others'": most hold it outright, and
 * everyone else is named under another way.
 */
function isTheOthers(who: string, all: string[]): boolean {
  const marks = [...who];
  return marks.filter((mark) => mark === '#').length >= MANY
    && marks.every((mark, slot) => mark === '#' || all.some((other) => other !== who && other[slot] !== '.'));
}

/** Those with one mark in a way: "Warsh from Nāfiʿ, Abū ʿAmr". */
function namesWith(mark: string, who: string): string {
  const alone = [...who].map((other) => (other === mark ? mark : '.')).join('');
  return holdersOf({ who: alone }).flatMap((group) => group.holders).map((holder) => {
    const from = holder.aside?.split(', ').find((part) => part.startsWith('from '));
    return unbroken(from ? `${holder.name} ${from}` : holder.name);
  }).join(', ');
}

/** Who reads a way, in words: outright first, then by some routes or in one state only. */
export function readersOfWay(who: string, all: string[]): string {
  const outright = isTheOthers(who, all) ? 'The others' : namesWith('#', who);
  const partly = Object.entries(MARKS).filter(([mark]) => mark !== '#' && who.includes(mark))
    .map(([mark, { said }]) => `${said}: ${namesWith(mark, who)}`);
  const said = [outright, ...partly].filter(Boolean).join('; ');
  return said.charAt(0).toUpperCase() + said.slice(1);
}

/** "1:274–303" as a citation of al-Nashr, with its page at Shamela. */
export function readCite(cite: string): Array<{ text: string; page: number }> {
  return cite.split(', ').map((part) => {
    const [, volume, first, last] = part.match(/^([12]):(\d+)(?:–(\d+))?$/) ?? [];
    if (!first) throw new Error(`Qira'at rules: "${cite}" is not a volume and page.`);
    return { text: `vol. ${volume}, ${last ? `pp. ${first}–${last}` : `p. ${first}`}`, page: Number(first) + (volume === '1' ? 1186778 : 1187269) };
  });
}
