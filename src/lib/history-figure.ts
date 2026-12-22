/* A history drawn to scale, from the words of its English text: how much of a
   chronicle falls under each year, or how long each chapter, region or volume
   is and the pages it is read in. Used by the evidence card and the contents
   of a book's page and by the strip in its reader. Pure, so it can be tested
   from Node. */
import type { HistoryBook, HistoryPage } from './history-book';

/** A chapter at least this share of its book has a line of its own. */
const LONG_SHARE = 0.045;
/** A chronicle with this many dated years is drawn year by year. */
const YEAR_CHART_MIN = 60;
/** Years whose number is printed over their bar. */
const PEAKS = 6;
/** Peaks closer than this many years share one label. */
const PEAK_GAP = 8;
/** Words under a year from which its cell is one shade darker. */
const YEAR_LEVELS = [120, 350, 1000];

const countWords = (html: string): number => {
  const text = html.replace(/<[^>]+>/g, ' ').trim();
  return text ? text.split(/\s+/).length : 0;
};

/* ── Years ───────────────────────────────────────────────────── */

/** The words under each dated year. A year that runs onto the next page of
    its chapter is counted whole. */
export function yearLengths(book: HistoryBook): Map<number, number> {
  const lengths = new Map<number, number>();
  let year: number | null = null;
  let chapter = -1;
  for (const page of book.pages) {
    if (page.chapter !== chapter) year = null;
    chapter = page.chapter;
    const dated = new Map(page.headings.flatMap((heading) => (heading.level === 3 && heading.year !== undefined ? [[heading.id, heading.year] as const] : [])));
    if (!dated.size && year === null) continue;
    for (const stretch of page.html.split(/(?=<h3 class="year")/)) {
      const id = stretch.match(/^<h3 class="year"[^>]*\bid="([^"]+)"/)?.[1];
      year = (id !== undefined ? dated.get(id) : undefined) ?? year;
      if (year !== null) lengths.set(year, (lengths.get(year) ?? 0) + countWords(stretch));
    }
  }
  return lengths;
}

/** 1 to 4 by how much the chronicle has under a year. */
export const yearLevel = (words: number): number => 1 + YEAR_LEVELS.filter((limit) => words >= limit).length;

export interface YearBar {
  year: number;
  words: number;
  /** 0 to 1 against the fullest year. */
  share: number;
  /** One of the fullest years: its number is printed. */
  peak: boolean;
}

export interface YearChart {
  kind: 'years';
  from: number;
  to: number;
  bars: YearBar[];
  /** The span of years each reign takes, in order. */
  reigns: Array<{ title: string; from: number; to: number }>;
}

function yearChart(book: HistoryBook, lengths: Map<number, number>): YearChart {
  const entries = [...lengths].sort((a, b) => a[0] - b[0]);
  const most = Math.max(...entries.map(([, words]) => words));
  const peaks: number[] = [];
  for (const [year] of [...entries].sort((a, b) => b[1] - a[1])) {
    if (peaks.length === PEAKS) break;
    if (peaks.every((peak) => Math.abs(peak - year) >= PEAK_GAP)) peaks.push(year);
  }
  return {
    kind: 'years',
    from: entries[0][0],
    to: entries[entries.length - 1][0],
    bars: entries.map(([year, words]) => ({ year, words, share: words / most, peak: peaks.includes(year) })),
    reigns: book.chapters.flatMap((chapter) => (chapter.years ? [{ title: chapter.title, from: chapter.years[0], to: chapter.years[1] }] : [])),
  };
}

/* ── Lines ───────────────────────────────────────────────────── */

export interface BookLine {
  title: string;
  /** Chapters the line stands for: one long one, a run of short ones, or a part. */
  chapters: number[];
  words: number;
  /** Each segment's share of the longest line, 0 to 1. */
  segments: number[];
  /** What the segments are. */
  unit: 'page' | 'chapter';
}

export interface LineChart {
  kind: 'lines';
  lines: BookLine[];
}

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

function lineChart(book: HistoryBook): LineChart {
  const wordsOf = (index: number): number => book.chapters[index].words;
  const drafts: Array<Omit<BookLine, 'segments'> & { lengths: number[] }> = [];
  if (book.parts.length > 1) {
    for (const part of book.parts) {
      drafts.push({
        title: part.title ?? part.label ?? '',
        chapters: part.chapters,
        words: sum(part.chapters.map(wordsOf)),
        lengths: part.chapters.map(wordsOf),
        unit: 'chapter',
      });
    }
  } else {
    let run: number[] = [];
    const flush = () => {
      if (!run.length) return;
      const lengths = run.map(wordsOf);
      drafts.push({ title: run.length === 1 ? book.chapters[run[0]].title : '', chapters: run, words: sum(lengths), lengths, unit: 'chapter' });
      run = [];
    };
    book.chapters.forEach((chapter, index) => {
      if (chapter.words < book.words * LONG_SHARE) {
        run = [...run, index];
        return;
      }
      flush();
      drafts.push({ title: chapter.title, chapters: [index], words: chapter.words, lengths: chapter.pages.map((page) => book.pages[page].words), unit: 'page' });
    });
    flush();
  }
  const longest = Math.max(...drafts.map((draft) => draft.words));
  return {
    kind: 'lines',
    lines: drafts.map(({ lengths, ...line }) => ({ ...line, segments: lengths.map((length) => length / longest) })),
  };
}

export interface LongestLines {
  /** In the book's own order; `share` is 0 to 1 against the longest. */
  lines: Array<{ title: string; words: number; share: number }>;
  /** Chapters that stand outside those lines. */
  others: number;
}

/** The longest named lines of a book, for a figure with room for only a few. */
export function longestLines(chart: LineChart, max: number): LongestLines {
  const named = chart.lines.filter((line) => line.title);
  const kept = new Set([...named].sort((a, b) => b.words - a.words).slice(0, max));
  const most = Math.max(...[...kept].map((line) => line.words));
  return {
    lines: chart.lines.filter((line) => kept.has(line)).map(({ title, words }) => ({ title, words, share: words / most })),
    others: sum(chart.lines.filter((line) => !kept.has(line)).map((line) => line.chapters.length)),
  };
}

export type BookChart = YearChart | LineChart;

/** The figure that shows how a book is built: by year where it is a chronicle
    throughout, otherwise by its parts or its chapters. */
export function bookChart(book: HistoryBook): BookChart {
  const lengths = book.layout === 'annals' && book.parts.length === 1 ? yearLengths(book) : new Map<number, number>();
  return lengths.size >= YEAR_CHART_MIN ? yearChart(book, lengths) : lineChart(book);
}

/* ── The reader's strip ──────────────────────────────────────── */

/** The strip is drawn in a box this wide. */
export const STRIP_WIDTH = 1000;
const CHAPTER_GAP = 3;
const PAGE_GAP = 1;

export interface PageStrip {
  /** An SVG path of the pages before this one, and of those after it. */
  before: string;
  after: string;
  /** Where this page lies, in the strip's own units. */
  x: number;
  width: number;
}

/** Every page of the book in one line, as wide as it is long, with a wider
    break where a chapter ends. */
export function pageStrip(book: HistoryBook, current: HistoryPage): PageStrip {
  const gaps = book.pages.map((page, index) => (index === 0 ? 0 : page.chapter === book.pages[index - 1].chapter ? PAGE_GAP : CHAPTER_GAP));
  const scale = Math.max(0.1, STRIP_WIDTH - sum(gaps)) / book.words;
  const at = book.pages.indexOf(current);
  const round = (value: number): number => Math.round(value * 100) / 100;
  let x = 0;
  const strip: PageStrip = { before: '', after: '', x: 0, width: 0 };
  const cells = book.pages.map((page, index) => {
    x += gaps[index];
    const cell = { x: round(x), width: round(page.words * scale) };
    x += page.words * scale;
    return cell;
  });
  const path = (items: typeof cells): string => items.map((cell) => `M${cell.x} 0h${cell.width}v1h-${cell.width}z`).join('');
  return { ...strip, before: path(cells.slice(0, at)), after: path(cells.slice(at + 1)), ...cells[at] };
}
