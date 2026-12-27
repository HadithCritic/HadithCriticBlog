/* How a longer hadith text is divided into pages. One whose chapters are of
   some length gives each a page. One of many short chapters is read a book to
   a page, and a long book, or a text without books, a run of chapters to a
   page. Where a text has very many books, the short ones share pages. No
   chapter is cut in two. */
import type { TextSection } from './hadith-text';
import editorialTitles from '../data/hadith/bukhari-editorial-chapter-titles.json' with { type: 'json' };

export interface PageChapter {
  section: TextSection;
  /** Its number within the book; null for what stands before the first chapter. */
  place: number | null;
}

export interface TextPage {
  n: number;
  title: string;
  titleAr: string | null;
  /** "Chapters 1 to 35", where the book it belongs to takes several pages. */
  run: string | null;
  /** Whether it is the first page of its book. */
  opensBook: boolean;
  chapters: PageChapter[];
  reports: number;
  /** The first and last number its reports have in the edition. */
  numbers: string | null;
}

/** Many chapters, or short ones: such a text is not read a chapter to a page. */
const MOST_PAGES = 100;
const SHORT_CHAPTER = 350;
/** Arabic words a page of several chapters may hold, and aims at when a book is split. */
const FULL_PAGE = 15_000;
const SPLIT_PAGE = 12_000;
/** A book of fewer words may share a page, in a text of very many books. */
const SHORT_BOOK = 1_000;
const SHARED_PAGE = 5_000;

const wordsIn = (section: TextSection): number => section.records
  .flatMap((record) => record.parts)
  .reduce((sum, part) => sum + part.ar.split(/\s+/).filter(Boolean).length, 0);

const total = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);

/** Whether a page of the text holds several of its chapters. */
export function isGrouped(sections: TextSection[]): boolean {
  return sections.length > MOST_PAGES || total(sections.map(wordsIn)) / sections.length < SHORT_CHAPTER;
}

/** Consecutive items that share a key, kept together. */
function runsOf<T>(items: T[], keyOf: (item: T, index: number) => unknown): T[][] {
  const runs: T[][] = [];
  let last: unknown;
  items.forEach((item, index) => {
    const key = keyOf(item, index);
    if (index > 0 && key === last) runs.at(-1)!.push(item);
    else runs.push([item]);
    last = key;
  });
  return runs;
}

/** A book cut at its chapters into pages of about the same length. */
function splitBook(chapters: PageChapter[]): PageChapter[][] {
  const sizes = chapters.map(({ section }) => wordsIn(section));
  const all = total(sizes);
  if (all <= FULL_PAGE) return [chapters];
  const each = all / Math.ceil(all / SPLIT_PAGE);
  let before = 0;
  const pageOf = sizes.map((size) => {
    const page = Math.floor((before + size / 2) / each);
    before += size;
    return page;
  });
  return runsOf(chapters, (_, index) => pageOf[index]);
}

function numbersIn(chapters: PageChapter[]): string | null {
  const labels = chapters.flatMap(({ section }) => section.records)
    .filter((record) => record.kind === 'report' && record.label)
    .map((record) => record.label!);
  if (labels.length === 0) return null;
  const [first, last] = [labels[0], labels.at(-1)!];
  return first === last ? `no. ${first}` : `nos. ${first} to ${last}`;
}

function runTitle(chapters: PageChapter[], one: string): string {
  const places = chapters.flatMap(({ place }) => place ?? []);
  if (places.length === 0) return 'Opening';
  const [first, last] = [places[0], places.at(-1)];
  return first === last ? `${one} ${first}` : `${one}s ${first} to ${last}`;
}

type Unnumbered = Omit<TextPage, 'n'>;

const measured = (chapters: PageChapter[]) => ({
  chapters,
  reports: total(chapters.map(({ section }) => section.reports)),
  numbers: numbersIn(chapters),
});

function chapterPages(sections: TextSection[]): Unnumbered[] {
  return sections.map((section) => ({
    title: section.title ?? `Section ${section.n}`,
    titleAr: section.titleAr,
    run: null,
    opensBook: section.opensPart,
    ...measured([{ section, place: section.n }]),
  }));
}

const nameOf = ({ section }: PageChapter): string | undefined => section.title?.replace(/, may God be pleased with \w+$/, '');

/** A page of several short books: each is a chapter of it, under its own heading. */
function sharedPage(books: TextSection[][]): Unnumbered {
  const chapters = books.flat().map((section, index): PageChapter => ({ section: { ...section, named: true }, place: index + 1 }));
  return {
    title: `${nameOf(chapters[0])} and ${chapters.length === 2 ? nameOf(chapters[1]) : `${chapters.length - 1} more`}`,
    titleAr: null,
    run: null,
    opensBook: false,
    ...measured(chapters),
  };
}

/** The books in order, neighboring short ones gathered where there are very many. */
function gatherBooks(books: TextSection[][]): TextSection[][][] {
  if (books.length <= MOST_PAGES) return books.map((book) => [book]);
  let held = 0;
  let group = 0;
  let wasShort = false;
  return runsOf(books, (book) => {
    const words = total(book.map(wordsIn));
    const short = book.length === 1 && !book[0].named && words < SHORT_BOOK;
    if (!short || !wasShort || held + words > SHARED_PAGE) {
      group += 1;
      held = 0;
    }
    held += words;
    wasShort = short;
    return group;
  });
}

function bookPages(sections: TextSection[]): Unnumbered[] {
  const hasBooks = sections.some((section) => section.part);
  /* An opening formula with no heading goes with the book it stands before. */
  const bookOf = (section: TextSection, index = sections.indexOf(section)): string | null | undefined =>
    (hasBooks ? section.part?.en ?? section.title ?? sections[index + 1]?.part?.en : null);
  return gatherBooks(runsOf(sections, bookOf)).flatMap((books) => {
    if (books.length > 1) return [sharedPage(books)];
    const [book] = books;
    let place = 0;
    const chapters = book.map((section): PageChapter => ({ section, place: section.named ? (place += 1) : null }));
    const pages = splitBook(chapters);
    const first = book.find((section) => section.part ?? section.title) ?? book[0];
    const heading = first.part ?? { en: first.title ?? undefined, ar: first.titleAr ?? undefined };
    return pages.map((held, index): Unnumbered => {
      const run = pages.length > 1 ? runTitle(held, hasBooks ? 'Chapter' : 'Section') : null;
      return {
        title: (hasBooks ? heading.en : run) ?? 'The text',
        titleAr: (hasBooks && heading.ar) || null,
        run: hasBooks ? run : null,
        opensBook: hasBooks && index === 0,
        ...measured(held),
      };
    });
  });
}

const known = new WeakMap<TextSection[], TextPage[]>();

/** The pages of a text, in reading order. */
export function pagesOf(sections: TextSection[]): TextPage[] {
  const before = known.get(sections);
  if (before) return before;
  const pages = (isGrouped(sections) ? bookPages(sections) : chapterPages(sections)).map((page, index) => ({ n: index + 1, ...page }));
  known.set(sections, pages);
  return pages;
}

const LISTED = 110;

/** Name abbreviations and citations are not sentence endings. */
const ABBREVIATION = /(?:^|[^\p{L}\p{M}])(?:b|bt|ibn|no|nos|vol|pp?|ed|e\.g|i\.e|cf|etc|dr|mr|st)\.$/iu;
const INITIAL = /(?:^|[^\p{L}\p{M}])\p{Lu}\.$/u;

/** A title short enough for a list; never treat a name abbreviation as a sentence. */
export function shortTitle(title: string): string {
  if (title.length <= LISTED || (title.length === LISTED + 1 && title.endsWith('…'))) return title;
  const prefix = title.slice(0, LISTED);
  for (const match of prefix.matchAll(/[.;](?=\s)/g)) {
    const end = match.index! + 1;
    if (end < 18) continue;
    const sentence = prefix.slice(0, end);
    if (ABBREVIATION.test(sentence) || INITIAL.test(sentence)) continue;
    return sentence.replace(/[.;]$/, '');
  }
  const cut = prefix.replace(/\s+\S*$/, '').trim();
  const complete = cut.replace(/(?:\s+(?:b\.|bt\.|ibn|Abū|Abī|al-|no\.|vol\.|p\.|and|or|the|of|to|from|with|in))+$/iu, '').replace(/[\s,?:;.–—-]+$/u, '');
  return (complete || cut || prefix).trim() + '…';
}

type HeadingDisplay = { title: string; ar: string | null; kind: 'source' | 'abridged' | 'editorial' };
const editorial: Record<string, { en: string; ar: string }> = editorialTitles;

/** Display-only labels. Source headings remain unchanged in TextSection and JSON. */
export function chapterHeading(section: TextSection, slug: string): HeadingDisplay {
  const title = section.title ?? '';
  const ar = section.titleAr;
  if (slug !== 'sahih-al-bukhari' || !section.named) return { title, ar, kind: 'source' };
  if (title === 'Chapter (untitled)' && ar?.normalize('NFD').replace(/\p{M}/gu, '').trim() === 'باب') {
    const label = editorial[section.records[0]?.id ?? ''];
    if (label) return { title: label.en, ar: label.ar, kind: 'editorial' };
  }
  if (title.length > 160 || (ar?.length ?? 0) > 220) {
    const excerpt = (value: string): string => {
      const sura = value.match(/^Sūrat\s+[^.;:]+(?=[.;:])/u)?.[0];
      const arabic = /\p{Script=Arabic}/u.test(value);
      // Preserve the exact Arabic prefix, stopping at a clear source-commentary transition.
      const transition = arabic ? [...value.matchAll(/\S+/gu)].find((token, i) => i >= 3 && token.index! >= 15 && token.index! <= 110 && /^(?:وقال|وقوله|قال)$/.test(token[0].normalize('NFD').replace(/\p{M}/gu, ''))) : undefined;
      const short = sura && sura.length < 80 ? sura : transition ? value.slice(0, transition.index).trim() : shortTitle(value);
      return short === value || short.endsWith('…') ? short : short + '…';
    };
    return { title: excerpt(title), ar: ar ? excerpt(ar) : null, kind: 'abridged' };
  }
  return { title, ar, kind: 'source' };
}

export function chapterNavigationTitle(section: TextSection, slug: string): string {
  const heading = chapterHeading(section, slug);
  return heading.kind === 'editorial' ? '[Editorial] ' + heading.title : heading.title;
}
