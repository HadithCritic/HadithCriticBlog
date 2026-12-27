/* What the reading pages of the commentaries print around the text itself: the
   verse at the head of each card with the quoted words marked, the reports that
   follow each other on one verse, and the map of a surah's verses. Build time
   only. */
import quranVerses from '../data/quran/quran-verses.json' with { type: 'json' };
import { arabicHtml, authorityOf, chainEnd, splitRef, type BookReport } from './tafsir-book.ts';
import { arabicChainLength, verseSpan, type VerseSection } from './tafsir-book-sections.ts';
import { markVerses, phraseIn, repeatedIn, verseWords, type VersePiece } from './tafsir-verse.ts';

const quran = quranVerses as Record<string, { ar: string; en: string } | undefined>;

/* ── The verse at the head of a card ─────────────────────────────── */

export interface CardVerse { verse: number; ar: VersePiece[]; en: string }

/** The site's Qur'an text leaves out 9:128 and 9:129: a card on one of them has no verse at its head. */
const known = (refs: string[]): string[] => refs.filter((ref) => quran[ref]);

const cardVerses = (refs: string[], find: Parameters<typeof markVerses>[1]): CardVerse[] => {
  const pieces = markVerses(known(refs).map((ref) => quran[ref]!.ar), find);
  return known(refs).map((ref, index) => ({ verse: splitRef(ref).verse, ar: pieces[index], en: quran[ref]!.en }));
};

/** The verses of a section, the words of its first phrase marked 0, of the second 1, and so on. */
export const sectionVerses = ({ groups }: VerseSection): CardVerse[] =>
  cardVerses(groups[0].reports[0].verses, (words) => groups.map(({ lemma }) => (lemma ? phraseIn(words, lemma.ar) : null)));

/** The verses reports explain, with the words any of them repeats marked. */
export const reportVerses = (reports: BookReport[]): CardVerse[] =>
  cardVerses(reports[0].verses, (words) => reports.flatMap((report) => repeatedIn(words, report.ar)));

export const isMarked = (verses: CardVerse[], mark: number): boolean => verses.some(({ ar }) => ar.some((piece) => piece.mark === mark));
/** Whether one phrase is all there is of the verses above it. */
export const isWhole = (verses: CardVerse[], mark: number): boolean => verses.length > 0 && verses.every(({ ar }) => ar.every((piece) => piece.mark === mark));

const INCIPIT_WORDS = 7;
/** The first words of a phrase that is printed whole in the verse above it. */
export function incipit(text: string): string {
  const words = text.split(/\s+/);
  return words.length > INCIPIT_WORDS + 2 ? `${words.slice(0, INCIPIT_WORDS).join(' ')} …` : text;
}

/* ── Reports in the order of a manuscript ────────────────────────── */

export interface VerseRun { id: string; /** "Verse 3:97", "Verses 2:1–2". */ title: string; label: string; reports: BookReport[] }

/** Reports that follow each other on the same verse, as one card. Nothing is moved. */
export function verseRuns(reports: BookReport[]): VerseRun[] {
  const runs = reports.reduce<BookReport[][]>((found, report) => {
    const last = found.at(-1);
    return last && report.verses.length > 0 && last[0].verses.join() === report.verses.join()
      ? [...found.slice(0, -1), [...last, report]]
      : [...found, [report]];
  }, []);
  return runs.map((run, index) => {
    const { verses } = run[0];
    const inferred = run.every((report) => report.inferred);
    const span = verses.length ? `${splitRef(verses[0]).surah}:${verseSpan(verses.map((ref) => splitRef(ref).verse))}` : '';
    return {
      id: `s${index + 1}`,
      title: span ? `${verses.length > 1 ? 'Verses' : 'Verse'} ${span}` : 'No verse named',
      label: inferred ? `[${span}]` : span,
      reports: run,
    };
  });
}

const NAME = /^(?:(?:al-)?[A-Z][\w']*|al-[A-Z][\w']*|ibn|and)(?: (?:(?:al-)?[A-Z][\w']*|ibn|and))*$/;
/** Whom a report comes from, where its chain ends in a name and nothing else. */
export function namedAuthority(report: BookReport): string | null {
  const name = authorityOf(report);
  return name && NAME.test(name) ? name : null;
}

/** The Arabic of a report with its chain set apart. The manuscript often goes
    from the last teacher straight to the words of the verse: the chain ends there. */
export function arabicReportHtml(report: BookReport): string {
  const length = arabicChainLength(report);
  const chain = report.ar.slice(0, length);
  const quoted = report.verses.flatMap((ref) => repeatedIn(verseWords(chain), quran[ref]?.ar ?? ''))[0];
  const until = quoted ? verseWords(chain).slice(0, quoted.from).join(' ').length : length;
  const end = chainEnd(report.ar, until);
  return end ? `<span class="tb-chain">${arabicHtml(report.ar.slice(0, end))}</span>${arabicHtml(report.ar.slice(end))}` : arabicHtml(report.ar);
}

/* ── The map of a surah's verses ─────────────────────────────────── */

/** `kind` is a class of the map's cells (styles/tafsir/reader.css); a verse with no link is not explained. */
export interface MapCell { verse: number; kind?: string; href?: string; says: string }

const plural = (amount: number, word: string): string => `${amount} ${word}${amount === 1 ? '' : 's'}`;

/** A cell for each verse, by whether its reports are of the first kind, of the second, or of both. */
export function reportCells(verses: number, entries: { verse: number; reports: { report: BookReport }[] }[], isFirst: (report: BookReport) => boolean): MapCell[] {
  const found = new Map(entries.map((entry) => [entry.verse, entry.reports.map(({ report }) => report)]));
  return Array.from({ length: verses }, (_, index) => {
    const verse = index + 1;
    const reports = found.get(verse);
    if (!reports) return { verse, says: `Verse ${verse}: not explained` };
    const first = reports.filter(isFirst).length;
    return { verse, href: `#v${verse}`, kind: first === reports.length ? 'is-first' : first ? 'is-both' : 'is-second', says: `Verse ${verse}: ${plural(reports.length, 'report')}` };
  });
}

const STEPS = 4;
/** A cell for each verse, darker the more reports it has. */
export function countCells(counts: number[], hrefOf: (verse: number) => string): MapCell[] {
  const sorted = counts.filter(Boolean).sort((a, b) => a - b);
  const step = (count: number): number => 1 + Math.min(STEPS - 1, Math.floor((sorted.indexOf(count) / sorted.length) * STEPS));
  return counts.map((count, index) => ({
    verse: index + 1,
    href: hrefOf(index + 1),
    kind: count ? `is-step-${step(count)}` : 'is-step-0',
    says: `Ayah ${index + 1}: ${plural(count, 'report')}`,
  }));
}
