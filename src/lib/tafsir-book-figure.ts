/* The figures of a commentary read as a book, drawn from its reports: the
   strip of surahs under the reading bar, the marks of one surah in order, and
   the order of the manuscript against the order of the verses. */
import { hasChain, splitRef, type BookSurah, type TafsirBook } from './tafsir-book.ts';

export const STRIP_WIDTH = 1000;
const STRIP_GAP = 1.2;

export interface BookStripFigure {
  before: string;
  after: string;
  x: number;
  width: number;
}

const bar = (x: number, width: number, height = 1, y = 0): string => `M${x.toFixed(2)} ${y}h${width.toFixed(2)}v${height}h-${width.toFixed(2)}z`;

/** Every surah as long as it has reports, with the one being read apart. */
export function surahStrip(book: TafsirBook, here: number): BookStripFigure {
  const total = book.surahs.reduce((sum, surah) => sum + surah.reports.length, 0);
  const unit = (STRIP_WIDTH - STRIP_GAP * (book.surahs.length - 1)) / total;
  let x = 0;
  const spans = book.surahs.map((surah) => {
    const span = { n: surah.n, x, width: surah.reports.length * unit };
    x += span.width + STRIP_GAP;
    return span;
  });
  const current = spans.find((span) => span.n === here);
  if (!current) throw new Error(`${book.id} has no surah ${here}.`);
  const draw = (list: typeof spans): string => list.map((span) => bar(span.x, span.width)).join('');
  return { before: draw(spans.filter((s) => s.n < here)), after: draw(spans.filter((s) => s.n > here)), x: current.x, width: current.width };
}

export interface SurahMarks {
  /** Width of the drawing: one unit a report. */
  width: number;
  /** Reports with a chain, full height. */
  chained: string;
  /** Reports without one, short, from the foot. */
  own: string;
  chainedCount: number;
}

export const MARK_HEIGHT = 10;
const MARK_WIDTH = 0.62;
const OWN_HEIGHT = 4.5;

/** One mark for each report of a surah, in the manuscript's order. */
export function surahMarks(surah: BookSurah): SurahMarks {
  const marks = surah.reports.map((report, index) => ({ index, chained: hasChain(report) }));
  const draw = (chained: boolean, height: number): string =>
    marks.filter((mark) => mark.chained === chained).map((mark) => bar(mark.index, MARK_WIDTH, height, MARK_HEIGHT - height)).join('');
  return {
    width: surah.reports.length,
    chained: draw(true, MARK_HEIGHT),
    own: draw(false, OWN_HEIGHT),
    chainedCount: marks.filter((mark) => mark.chained).length,
  };
}

export interface OrderPoint {
  /** 0 to 1 across the reports, and 0 to 1 down the verses. */
  x: number;
  y: number;
  chained: boolean;
}

export interface OrderFigure {
  points: OrderPoint[];
  /** The same reports sorted by verse, as an SVG path in the same square. */
  sorted: { x: number; y: number }[];
  /** Reports on verses of other surahs, or on none, which are not drawn. */
  left: number;
}

/** Each report of a surah by its place in the book and the verse it explains. */
export function orderFigure(surah: BookSurah, verseCount: number): OrderFigure {
  const total = surah.reports.length;
  const own = surah.reports.flatMap((report, index) => {
    const ref = report.verses.map(splitRef).find((item) => item.surah === surah.n);
    return ref ? [{ x: (index + 0.5) / total, y: (ref.verse - 0.5) / verseCount, chained: hasChain(report) }] : [];
  });
  const sorted = [...own].sort((a, b) => a.y - b.y).map((point, index) => ({ x: (index + 0.5) / own.length, y: point.y }));
  return { points: own, sorted, left: total - own.length };
}
