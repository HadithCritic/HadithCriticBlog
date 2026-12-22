/* The histories as the front page and the project card draw them. The
   chronology places every work in src/data/history/history.ts at its author's
   death on a hijri axis, with a bar for the words of its English reader; the
   shelf adds what the front page shows of each book. Build time only. */
import { deathDate, historySources, readerFor, roundedWords } from '../data/history/history';
import { dodge, formatCount, requireCount, sharesOf, sum, timeAxis, type AxisTick } from './home-data-core';
import { bookChart, longestLines, type LongestLines, type YearChart } from './history-figure';
import { bookFacts, loadBook, type BookFacts } from './history-library';

/** Years between ticks on the axis. */
const TICK_STEP = 20;
/** Closest two bars may stand, as a share of the axis width. */
const BAR_GAP = 3.6;
/** How far in from either end a bar may sit, so it never hangs off the axis. */
const EDGE = 1.5;

export interface ChronologyBook {
  id: string;
  title: string;
  author: string;
  authorShort: string;
  died: string;
  /** Where the author's death falls on the axis, 0 to 100. */
  x: number;
  /** Where the bar stands, moved off its neighbors when two deaths are close. */
  barX: number;
  /** The bar's height against the longest open reader, or null while the book is not open. */
  share: number | null;
  /** "128 reading pages, about 468,000 words", or "Not open yet". */
  facts: string;
  href: string | null;
}

export interface ChronologyFigure {
  ticks: AxisTick[];
  books: ChronologyBook[];
  open: number;
  words: number;
}

export function historyChronology(): ChronologyFigure {
  const axis = timeAxis(historySources.map((source) => source.died.ah), TICK_STEP);
  const readers = historySources.map(readerFor);
  const words = readers.map((reader, index) =>
    reader ? requireCount(`${historySources[index].id} words`, reader.words) : 0,
  );
  const shares = sharesOf(words);
  const xs = historySources.map((source) => axis.at(source.died.ah));
  const barXs = dodge(xs, BAR_GAP, EDGE, 100 - EDGE);

  const books = historySources.map((source, index): ChronologyBook => {
    const reader = readers[index];
    return {
      id: source.id,
      title: source.title,
      author: source.author,
      authorShort: source.authorShort,
      died: deathDate(source),
      x: xs[index],
      barX: barXs[index],
      share: reader ? shares[index] : null,
      facts: reader
        ? `${formatCount(requireCount(`${source.id} pages`, reader.entries))} reading pages, ${roundedWords(reader.words)}`
        : 'Not open yet',
      href: reader?.href ?? null,
    };
  });

  const open = books.filter((book) => book.href).length;
  if (!open) throw new Error('Front page: no history reader is open to place on the chronology.');
  return { ticks: axis.ticks, books, open, words: sum(words) };
}

/* ── The shelf ───────────────────────────────────────────────── */

/** The book that stands open when the page loads. */
const OPEN_FIRST = 'khalifa-ibn-khayyat';
/** Most chapters or parts a book's figure names. */
const LINES_MAX = 4;
/** Where the front of each book is cut from its painting, in cells from the
    painting's left edge (public/images/history/covers/<slug>-tall.png). */
const COVER_LEFT: Record<string, number> = {
  'book-of-apostasy': 12,
  khalifa: 66,
  'genealogies-of-quraysh': 160,
  'well-informed': 200,
  'conquests-of-egypt-and-the-maghrib': 172,
  'book-of-knowledge': 190,
  'knowledge-and-history': 214,
  'futuh-al-buldan': 30,
};

export type ShelfFigure = (LongestLines & { kind: 'lines' }) | YearChart;

export interface ShelfBook {
  id: string;
  /** The reader's folder name, or null while the book is not open. */
  slug: string | null;
  title: string;
  /** The Arabic title in transliteration. */
  original: string | null;
  arabic: string;
  author: string;
  authorShort: string;
  /** "d. 240/854". */
  died: string;
  year: string;
  form: string;
  arrangement: string;
  description: string;
  /** Where the author's death falls on the axis, 0 to 100. */
  x: number;
  /** 0 to 1 by the words of its English, against the longest book. */
  thickness: number;
  coverLeft: number;
  href: string | null;
  facts: BookFacts | null;
  figure: ShelfFigure | null;
  openFirst: boolean;
}

export interface HistoryShelfFigure {
  ticks: AxisTick[];
  books: ShelfBook[];
}

export async function historyShelf(): Promise<HistoryShelfFigure> {
  const { ticks, books } = historyChronology();
  if (!historySources.some((source) => source.id === OPEN_FIRST)) throw new Error(`Front page: no history is called ${OPEN_FIRST}.`);
  const shelf = await Promise.all(
    historySources.map(async (source, index): Promise<ShelfBook> => {
      const slug = source.reader?.slug ?? null;
      const book = slug ? await loadBook(slug) : null;
      const chart = book && bookChart(book);
      const [, title, original] = source.title.match(/^(.*?) \((.*)\)$/) ?? [null, source.title, null];
      if (slug && COVER_LEFT[slug] === undefined) throw new Error(`Front page: choose where the cover of ${slug} is cut.`);
      return {
        id: source.id,
        slug,
        title,
        original,
        arabic: source.arabic,
        author: source.author,
        authorShort: source.authorShort,
        died: deathDate(source),
        year: `${source.died.circa ? 'c. ' : ''}${source.died.ah}`,
        form: source.form,
        arrangement: source.arrangement,
        description: source.description,
        x: books[index].x,
        thickness: books[index].share ?? 0,
        coverLeft: slug ? COVER_LEFT[slug] : 0,
        href: books[index].href,
        facts: book && bookFacts(book),
        figure: chart && (chart.kind === 'years' ? chart : { kind: 'lines', ...longestLines(chart, LINES_MAX) }),
        openFirst: source.id === OPEN_FIRST,
      };
    }),
  );
  return { ticks, books: shelf };
}
