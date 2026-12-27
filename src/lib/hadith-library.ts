/* The hadith library: its categories and texts (src/data/hadith/library.json)
   with the size of each (texts-index.json, written by the importer). A text is
   published by listing it in library.json and running the import; a category
   shows once it holds a text. */
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import library from '../data/hadith/library.json';
import sizes from '../data/hadith/texts-index.json';
import type { CompilerRegion } from '../data/hadith/compiler-regions';
import { prepareText, type HadithText, type TextFile } from './hadith-text';

export interface LibraryText {
  slug: string;
  category: string;
  title: string;
  ar: string;
  /** The title in plain English. */
  gloss: string;
  compiler: string;
  died: number;
  origin: string;
  region: CompilerRegion;
  /** The transmitter it comes through, shown after the compiler. */
  via?: string;
  about: string;
  /** Whether its page numbers are those of a digital edition, not a printed one. */
  digitalPages: boolean;
  reports: number;
  /** Pages of continuous prose, for a text that is not made of reports. */
  prosePages: number;
  chapters: number;
  /** The books or parts it is divided into; 0 where it has none. */
  books: number;
  /** What such a part is called, where it is not a book. */
  division: string;
  /** Whether it is read over several pages (lib/hadith-pages.ts). */
  long: boolean;
}

export interface LibraryCategory {
  id: string;
  title: string;
  about: string;
  texts: LibraryText[];
}

interface Size { reports: number; pages: number; books: number; sections: number; words: number }

/* Texts over this many Arabic words are read over several pages. */
const ONE_PAGE_LIMIT = 20_000;

const LIBRARY_HOME = '/projects/hadith/';

function readText(entry: (typeof library.texts)[number]): LibraryText {
  const size = (sizes as Record<string, Size | undefined>)[entry.slug];
  if (!size) throw new Error(`Hadith library: ${entry.slug} is listed but not imported. Run scripts/hadith/import-texts.mjs.`);
  return {
    slug: entry.slug,
    category: entry.category,
    title: entry.title,
    ar: entry.ar,
    gloss: entry.gloss,
    compiler: entry.compiler,
    died: entry.died,
    origin: entry.origin,
    region: entry.region as CompilerRegion,
    via: entry.via,
    about: entry.about,
    digitalPages: entry.pages === 'digital',
    reports: size.reports,
    prosePages: size.pages,
    chapters: size.sections,
    books: size.books,
    division: 'division' in entry ? entry.division as string : 'book',
    long: size.words > ONE_PAGE_LIMIT,
  };
}

/** Every published text, by the year its compiler died. */
export const LIBRARY_TEXTS: LibraryText[] = library.texts.map(readText).sort((a, b) => a.died - b.died);

export const LIBRARY_REPORTS = LIBRARY_TEXTS.reduce((sum, text) => sum + text.reports, 0);

export const LIBRARY_CATEGORIES: LibraryCategory[] = library.categories
  .map((category) => ({ ...category, texts: LIBRARY_TEXTS.filter((text) => text.category === category.id) }))
  .filter((category) => category.texts.length > 0);

export const plural = (count: number, one: string, many = `${one}s`): string =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

/** "160 reports", or "29 pages" for continuous prose. */
export const extentOf = (text: LibraryText): string =>
  text.reports ? plural(text.reports, 'report') : plural(text.prosePages, 'page');

/** "97 books" where a text has them, or its sections; null where it is not divided. */
export const divisionOf = ({ books, division, chapters }: LibraryText): string | null =>
  (books > 1 ? plural(books, division) : chapters > 1 ? plural(chapters, 'section') : null);

export const textHref = (slug: string): string => `${LIBRARY_HOME}${slug}/`;
export const pageHref = (slug: string, page: number): string => `${LIBRARY_HOME}${slug}/${page}/`;

/* The texts are read from disk as their pages are built. Bundled, all of them
   (over 100 MB) would stay in memory for the whole build. */
const TEXTS = path.resolve('src/data/hadith/texts');
const KEPT = 2;
const kept = new Map<string, { changed: number; text: HadithText }>();

/** A text, with the last few read kept for the pages that follow. */
export function loadText(slug: string): HadithText {
  const file = path.join(TEXTS, `${slug}.json`);
  const changed = statSync(file).mtimeMs;
  const known = kept.get(slug);
  if (known?.changed === changed) return known.text;
  const text = prepareText(JSON.parse(readFileSync(file, 'utf8')) as TextFile);
  kept.delete(slug);
  kept.set(slug, { changed, text });
  if (kept.size > KEPT) kept.delete(kept.keys().next().value!);
  return text;
}
