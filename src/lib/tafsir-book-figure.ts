/* The figures of a commentary read as a book, drawn from its reports: the
   strip of surahs under the reading bar, a mark for each report in order, and
   the order of the manuscript against the order of the verses. */
import { hasChain, splitRef, type BookReport, type BookSurah, type TafsirBook } from './tafsir-book.ts';

export const STRIP_WIDTH = 1000;
const STRIP_GAP = 1.2;

export interface BookStripFigure {
  before: string;
  after: string;
  x: number;
  width: number;
}

const bar = (x: number, width: number, height = 1, y = 0): string => `M${x.toFixed(2)} ${y}h${width.toFixed(2)}v${height}h-${width.toFixed(2)}z`;

/** Every surah as long as its share of the book, with the one being read apart; none is when `here` is not in the list. */
export function stripOf(surahs: { n: number; size: number }[], here: number): BookStripFigure {
  const total = surahs.reduce((sum, surah) => sum + surah.size, 0);
  const unit = (STRIP_WIDTH - STRIP_GAP * (surahs.length - 1)) / total;
  let x = 0;
  const spans = surahs.map(({ n, size }) => {
    const span = { n, x, width: size * unit };
    x += span.width + STRIP_GAP;
    return span;
  });
  const current = spans.find((span) => span.n === here);
  const draw = (list: typeof spans): string => list.map((span) => bar(span.x, span.width)).join('');
  return { before: draw(spans.filter((s) => s.n < here)), after: draw(spans.filter((s) => s.n > here)), x: current?.x ?? 0, width: current?.width ?? 0 };
}

/** Every surah as long as it has reports, with the one being read apart. */
export function surahStrip(book: TafsirBook, here: number): BookStripFigure {
  if (!book.surahs.some((surah) => surah.n === here)) throw new Error(`${book.id} has no surah ${here}.`);
  return stripOf(book.surahs.map((surah) => ({ n: surah.n, size: surah.reports.length })), here);
}

export interface ReportMarks {
  /** Width of the drawing: one unit a report. */
  width: number;
  /** The reports asked for, full height. */
  tall: string;
  /** The rest, short, from the foot. */
  short: string;
  tallCount: number;
}

export const MARK_HEIGHT = 10;
const MARK_WIDTH = 0.62;
const SHORT_HEIGHT = 4.5;

/** One mark for each report, in the book's order, tall where `isTall` holds. */
export function reportMarks<T = BookReport>(reports: T[], isTall: (report: T) => boolean): ReportMarks {
  const marks = reports.map((report, index) => ({ index, tall: isTall(report) }));
  const draw = (tall: boolean, height: number): string =>
    marks.filter((mark) => mark.tall === tall).map((mark) => bar(mark.index, MARK_WIDTH, height, MARK_HEIGHT - height)).join('');
  return {
    width: reports.length,
    tall: draw(true, MARK_HEIGHT),
    short: draw(false, SHORT_HEIGHT),
    tallCount: marks.filter((mark) => mark.tall).length,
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
