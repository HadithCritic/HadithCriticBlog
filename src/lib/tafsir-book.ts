/* A commentary read as a book: its reports in the order its author's text has
   them, surah by surah, with the verses as a way in and not as the order.
   al-Thawrī's is src/data/tafsir/commentaries/thawri.json (written by
   scripts/tafsir/build-tafsir-thawri.mjs) and Mujāhid's is mujahid.json beside
   it (set up by build-tafsir-mujahid.mjs and corrected by hand since). Another
   commentary joins by adding a file of the same shape and an entry in
   src/data/tafsir/tafsir-books.ts. Build time only. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface BookReport {
  /** The number the printed edition gives it, or our count through the book where it gives none. */
  n: number;
  /** Its place in the surah in the author's text; null where the edition gives none. */
  at: number | null;
  /** The surah the edition prints it under, when that is not the manuscript's. */
  printed?: number;
  /** A second place the manuscript has it, as "surah:place". */
  again?: string;
  /** The page of the printed edition. */
  page: number;
  /** The page it ends on, when that is not the same. */
  pageEnd?: number;
  /** The verses it explains, as "surah:verse". */
  verses: string[];
  /** Whether the verse was supplied from the context and is not printed in the edition. */
  inferred?: boolean;
  /** Verses of other surahs it cites along the way. */
  also?: string[];
  /** Whether the translator found the Arabic uncertain. */
  unclear?: boolean;
  ar: string;
  en: string;
  /** Whose words it hands down, where that is not the book's own author. */
  by?: string;
  note?: string;
  /** What was found wrong or doubtful in the source, as "kind: remark". */
  check?: string[];
  /** Words the edition adds from another source after the report. */
  addition?: { ar: string; en: string };
}

export interface BookSurah {
  n: number;
  /** The heading as the edition prints it. */
  heading: string;
  reports: BookReport[];
}

/** A part of the book that opens with its whole chain of transmission, at the head of a surah or inside one. */
export interface BookPart {
  n: number;
  /** The surah it opens in. */
  surah: number;
  /** Its first and last report. */
  from: number;
  to: number;
  page: number;
  pageEnd: number;
  /** What the copyist wrote at its end. */
  colophon?: { page: number; ar: string; en: string };
}

export interface TafsirBook {
  id: string;
  surahs: BookSurah[];
  parts?: BookPart[];
}

/** A report with the surah the manuscript has it under. */
export interface PlacedReport {
  surah: number;
  report: BookReport;
}

export interface VerseEntry {
  verse: number;
  /** Every report on the verse, those of its own surah first. */
  reports: PlacedReport[];
}

const cache = new Map<string, TafsirBook>();

export function loadTafsirBook(id: string): TafsirBook {
  const known = cache.get(id);
  if (known) return known;
  const book = JSON.parse(readFileSync(resolve('src/data/tafsir/commentaries', `${id}.json`), 'utf8')) as TafsirBook;
  cache.set(id, book);
  return book;
}

export function surahOf(book: TafsirBook, n: number): BookSurah {
  const surah = book.surahs.find((item) => item.n === n);
  if (!surah) throw new Error(`${book.id} has no surah ${n}.`);
  return surah;
}

/** The parts a surah stands in: two when a part opens inside it, none in a book without parts. */
export const partsOf = (book: TafsirBook, surah: BookSurah): BookPart[] =>
  (book.parts ?? []).filter((part) => part.from <= surah.reports.at(-1)!.n && part.to >= surah.reports[0].n);

/** The surahs by the part they begin in; a book without parts is one group. */
export const surahsByPart = (book: TafsirBook): { part?: BookPart; surahs: BookSurah[] }[] =>
  book.parts?.map((part) => ({ part, surahs: book.surahs.filter((surah) => partsOf(book, surah)[0] === part) })) ?? [{ surahs: book.surahs }];

export const placedReports = (book: TafsirBook): PlacedReport[] =>
  book.surahs.flatMap((surah) => surah.reports.map((report) => ({ surah: surah.n, report })));

export const splitRef = (ref: string): { surah: number; verse: number } => {
  const [surah, verse] = ref.split(':').map(Number);
  return { surah, verse };
};

/** The verses of one surah that any report in the book explains, in the Qur'an's order. */
export function versesOf(book: TafsirBook, surah: number): VerseEntry[] {
  const found = new Map<number, PlacedReport[]>();
  for (const placed of placedReports(book)) {
    for (const ref of placed.report.verses) {
      const at = splitRef(ref);
      if (at.surah === surah) found.set(at.verse, [...(found.get(at.verse) ?? []), placed]);
    }
  }
  const nearest = (placed: PlacedReport): number => (placed.surah === surah ? 0 : 1);
  return [...found]
    .map(([verse, reports]) => ({ verse, reports: [...reports].sort((a, b) => nearest(a) - nearest(b)) }))
    .sort((a, b) => a.verse - b.verse);
}

export const wordCount = (text: string): number => text.split(/\s+/).filter(Boolean).length;
export const surahWords = (surah: BookSurah): number => surah.reports.reduce((sum, report) => sum + wordCount(report.en), 0);

/** Places the edition gives to more than one report of a surah. */
export function sharedPlaces(surah: BookSurah): Map<number, number[]> {
  const byPlace = new Map<number, number[]>();
  for (const { at, n } of surah.reports) if (at !== null) byPlace.set(at, [...(byPlace.get(at) ?? []), n]);
  return new Map([...byPlace].filter(([, numbers]) => numbers.length > 1));
}

/* ── What the wording shows ──────────────────────────────────────── */

const VOWELS = /[\u064b-\u0652\u0670\u0640]/g;
const CHAIN = /(?:سفيان|سفين)(?:\s+(?!ذكر)\S+)?\s+(?:عن|ثنا|حدثنا|حدثني|أخبرنا|سمعت)\s/;

/* Mujāhid's book is taught down a line of teachers, and nearly every report
   names them from the last one: "Abd al-Rahman informed us, …". */
const TAUGHT = /^(?:[^"{﴿]*?\b(?:informed|related to) us\b|And by it \[)/;
const isTaught = (report: BookReport): boolean => TAUGHT.test(report.en);

/** Whether the report opens with a chain: Sufyān from someone, not Sufyān himself. */
export const hasChain = (report: BookReport): boolean => isTaught(report) || CHAIN.test(report.ar.replace(VOWELS, '').slice(0, 60));

/* Where the chain or the opening formula ends and the comment begins. */
const LEAD_EN = /﴿|: |, (?=on (?:His|the|this|a|God|reading)\b)|, (?=the like of it|likewise)|,? (?=that (?:he|she|they|the|a|this|when)\b)|, (?=(?:who|he|she|they)(?: both)? (?:said|used)\b)/;

/* Where a taught report turns from its teachers to what was said. */
const TAUGHT_END = /["{]|^ that\b|,? (?:who |and (?:he|they) |he )said\b|,? ?(?:⦗[^⦘]*⦘ )?(?:(?:on|regarding) )?(?:His|the) words\b|,? the (?:like of it|same)\b|, (?:on|that)\b|, to the same effect\b|, meaning\b/;
const LINK = /\b(?:informed|related to) (?:us|me)\b(?:, saying|; he said|, he said)?:?/g;

function taughtLength(en: string): number {
  const head = en.slice(0, en.search(/["{]/) >>> 0);
  /* "He said:" between two teachers is part of the chain, so look only after the last of them. */
  const says = head.search(/, who said\b/);
  const last = [...head.slice(0, says >>> 0).matchAll(LINK)].at(-1);
  const from = last ? last.index + last[0].length : 0;
  const end = en.slice(from).search(TAUGHT_END);
  const chain = en.slice(0, end < 0 ? en.length : from + end);
  const colon = chain.slice(from).search(/(?<!\([^)]*): \S/);
  return (colon < 0 ? chain : chain.slice(0, from + colon)).replace(/[\s:,]+$/, '').length;
}

/** Length of the chain at the start of an English report; 0 where none is set apart. */
export function chainLength(report: BookReport): number {
  if (isTaught(report)) return taughtLength(report.en);
  if (!hasChain(report)) return 0;
  const opening = /^(?:.*? (?:narrated|reported) to us(?:: (?:that )?)?)*/.exec(report.en)?.[0].length ?? 0;
  const at = report.en.slice(opening).search(LEAD_EN);
  return at >= 0 ? opening + at : 0;
}

const PAGE_EN = /⦗p\. \d+⦘ ?/g;

/** The last person a report is taken from: "Mujahid" for "Sufyan, from Mansur, from Mujahid, …". */
export function authorityOf(report: BookReport): string | null {
  const chain = report.en.slice(0, chainLength(report)).replace(PAGE_EN, '');
  if (isTaught(report)) {
    const last = chain.split(/,? from |(?:saying|he said): /).at(-1) ?? '';
    return last
      .replace(/,? (?:informed|related to) (?:us|me)\b.*$/, '')
      .replace(/^(?:I|We) (?:asked|heard) (.+?)(?: say| about .*)?$/, '$1')
      .trim() || null;
  }
  return chain.split(/,? from /).slice(1).at(-1)?.replace(/^\[|\]$|[,:]+$/g, '').trim() || null;
}

/* ── Markup ──────────────────────────────────────────────────────── */

export const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* The ornate parentheses do not mirror, so the pair that opens and closes an
   Arabic quotation stands back to front in English: there it is turned round. */
const quotedEn = (html: string): string => html.replace(/[﴿{]([^﴾}]*)[﴾}]/g, '<q>\uFD3E$1\uFD3F</q>');
const quotedAr = (html: string): string => html.replace(/[﴿{]([^﴾}]*)[﴾}]/g, '<q>\uFD3F$1\uFD3E</q>');

/* What the edition adds inside a line, the verse a quotation is from and where
   its page turns, is set back from the wording. */
const VERSE_TAG = /\[[^\[\]\d]+\d+(?:\s*[-,]\s*\d+)*\]/g;
const PAGE_TURN = /⦗([^⦘]*)⦘/g;
const setBack = (html: string): string =>
  html.replace(VERSE_TAG, '<span class="tb-marker">$&</span>').replace(PAGE_TURN, '<span class="tb-marker">[$1]</span>');

/** What a report says after its chain, as plain text for a quotation elsewhere. */
export const commentOf = (report: BookReport): string =>
  report.en.slice(chainLength(report))
    .replace(PAGE_EN, '')
    .replace(VERSE_TAG, '')
    .replace(/^[\s,:]+/, '')
    .replace(/^(?:who|and) said:\s*/, '')
    .replace(/[﴿﴾{}]/g, '"')
    .replace(/\s+(?=[\s,.;:])/g, '');

/** The end of a chain with the comma or colon after it, so that the chain can stand on lines of its own. */
export const chainEnd = (text: string, length: number): number => (length ? length + /^[\s,:;،]*/.exec(text.slice(length))![0].length : 0);

/** The English with its chain and its Qur'anic wording marked; every word stays as it is. */
export function englishHtml(report: BookReport): string {
  const length = chainEnd(report.en, chainLength(report));
  const chain = setBack(escapeHtml(report.en.slice(0, length)));
  const rest = setBack(quotedEn(escapeHtml(report.en.slice(length))));
  return chain ? `<span class="tb-chain">${chain}</span>${rest}` : rest;
}

const PRINTED_VERSE = /\((?:ال[آأا]ي[اةهت]?)[^)]*\)\s*\.?/g;

/** The Arabic with the edition's own verse marker, (الآية ٧), set apart. */
export const arabicHtml = (text: string): string =>
  setBack(quotedAr(escapeHtml(text))).replace(PRINTED_VERSE, '<span class="tb-marker">$&</span>');

/* ── Addresses ───────────────────────────────────────────────────── */

export const bookHref = (id: string): string => `/projects/tafsir/${id}/`;
export const surahHref = (id: string, surah: number): string => `${bookHref(id)}${surah}/`;
export const reportHref = (id: string, { surah, report }: PlacedReport): string => `${surahHref(id, surah)}#r${report.n}`;
export const verseHref = (id: string, surah: number, verse: number): string => `${surahHref(id, surah)}#v${verse}`;
