/* A commentary read as a book: its reports in the order its author's text has
   them, surah by surah, with the verses as a way in and not as the order.
   al-Thawrī's is the first (src/data/tafsir/commentaries/thawri.json, written
   by scripts/tafsir/build-tafsir-thawri.mjs); another commentary joins by
   adding a file of the same shape and an entry in
   src/data/tafsir/tafsir-books.ts. Build time only. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface BookReport {
  /** The number the printed edition gives it, which it is cited by. */
  n: number;
  /** Its place in the surah in the manuscript; null where the edition gives none. */
  at: number | null;
  /** The surah the edition prints it under, when that is not the manuscript's. */
  printed?: number;
  /** A second place the manuscript has it, as "surah:place". */
  again?: string;
  /** The page of the printed edition. */
  page: number;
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
  note?: string;
  /** Words the edition adds from another source after the report. */
  addition?: { ar: string; en: string };
}

export interface BookSurah {
  n: number;
  /** The heading as the edition prints it. */
  heading: string;
  reports: BookReport[];
}

export interface TafsirBook {
  id: string;
  surahs: BookSurah[];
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

/** Whether the report opens with a chain: Sufyān from someone, not Sufyān himself. */
export const hasChain = (report: BookReport): boolean => CHAIN.test(report.ar.replace(VOWELS, '').slice(0, 60));

/* Where the chain or the opening formula ends and the comment begins. */
const LEAD_EN = /﴿|: |, (?=on (?:His|the|this|a|God|reading)\b)|, (?=the like of it|likewise)|,? (?=that (?:he|she|they|the|a|this|when)\b)|, (?=(?:who|he|she|they)(?: both)? (?:said|used)\b)/;

/** Length of the chain at the start of an English report; 0 where none is set apart. */
export function chainLength(report: BookReport): number {
  if (!hasChain(report)) return 0;
  const opening = /^(?:.*? (?:narrated|reported) to us(?:: (?:that )?)?)*/.exec(report.en)?.[0].length ?? 0;
  const at = report.en.slice(opening).search(LEAD_EN);
  return at >= 0 ? opening + at : 0;
}

/** The last person a report is taken from: "Mujahid" for "Sufyan, from Mansur, from Mujahid, …". */
export function authorityOf(report: BookReport): string | null {
  const chain = report.en.slice(0, chainLength(report));
  return chain.split(/,? from /).slice(1).at(-1)?.replace(/^\[|\]$|[,:]+$/g, '').trim() || null;
}

/* ── Markup ──────────────────────────────────────────────────────── */

const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* The ornate parentheses do not mirror, so the pair that opens and closes an
   Arabic quotation stands back to front in English: there it is turned round. */
const quotedEn = (html: string): string => html.replace(/﴿([^﴾]*)﴾/g, '<q>\uFD3E$1\uFD3F</q>');
const quotedAr = (html: string): string => html.replace(/﴿[^﴾]*﴾/g, '<q>$&</q>');

/** The English with its chain and its Qur'anic wording marked; every word stays as it is. */
export function englishHtml(report: BookReport): string {
  const length = chainLength(report);
  const chain = escapeHtml(report.en.slice(0, length));
  const rest = quotedEn(escapeHtml(report.en.slice(length)));
  return chain ? `<span class="tb-chain">${chain}</span>${rest}` : rest;
}

const PRINTED_VERSE = /\((?:ال[آأا]ي[اةهت]?)[^)]*\)\s*\.?/g;

/** The Arabic with the edition's own verse marker, (الآية ٧), set apart. */
export const arabicHtml = (text: string): string =>
  quotedAr(escapeHtml(text)).replace(PRINTED_VERSE, '<span class="tb-marker">$&</span>');

/* ── Addresses ───────────────────────────────────────────────────── */

export const bookHref = (id: string): string => `/projects/tafsir/${id}/`;
export const surahHref = (id: string, surah: number): string => `${bookHref(id)}${surah}/`;
export const reportHref = (id: string, { surah, report }: PlacedReport): string => `${surahHref(id, surah)}#r${report.n}`;
export const verseHref = (id: string, surah: number, verse: number): string => `${surahHref(id, surah)}#v${verse}`;
