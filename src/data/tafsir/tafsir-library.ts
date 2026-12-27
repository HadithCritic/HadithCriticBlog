/* One view of the four commentaries for the pages that treat them alike: the
   front page's contents and the surah and verse routes. Mujāhid and al-Thawrī
   come from src/data/tafsir/tafsir-books.ts (read as books, a surah to a page),
   al-Zamakhsharī from src/data/tafsir/kashshaf.ts (read as a book too, passage
   by passage), and al-Ṭabarī from src/data/tafsir/tafsir.ts, a verse to a
   page. */
import suraNames from '../quran/quran-sura-names.json';
import { works } from './tafsir';
import { bookHref, loadTafsirBook, surahWords, verseHref, versesOf } from '../../lib/tafsir-book';
import { bookText, tafsirBooks } from './tafsir-books';
import { kashshaf, kashshafVerseHref } from './kashshaf';

export interface LibraryWork {
  id: string;
  name: string;
  /** The name on breadcrumbs and labels. */
  short: string;
  author: string;
  died: number;
  title: string;
  arabic: string;
  /** The line under the author's name at the top of a page. */
  attribution: string;
  portrait?: string;
  region?: string;
  /** Whether the Arabic of the edition is printed beside the English. */
  bilingual: boolean;
  /** Whether it is read as a book, in its own order, and not verse by verse. */
  book: boolean;
}

export type SurahState = 'available' | 'none' | 'pending';

export interface SurahEntry {
  n: number;
  latin: string;
  ar: string;
  verses: number;
  state: SurahState;
  /** Words of commentary in English. */
  words: number;
  /** 1 to 4 for an available surah, by how much commentary it has; 0 otherwise. */
  level: number;
  href: string | null;
  note: string;
}

const LEVELS = 4;
const names = suraNames as { n: number; ar: string; latin: string; verses: number }[];
const tabari = works[0];

/* The order the commentaries are shown in. */
const ORDER = ['mujahid', 'thawri', 'zamakhshari', 'tabari'];

export const libraryWorks: LibraryWork[] = [
  {
    id: kashshaf.id,
    name: kashshaf.name,
    short: kashshaf.short,
    author: kashshaf.author,
    died: kashshaf.died,
    title: kashshaf.title,
    arabic: kashshaf.arabic,
    attribution: kashshaf.attribution,
    bilingual: true,
    book: true,
  },
  ...tafsirBooks.map(({ painting, blurb, reading, ...text }) => ({ ...text, bilingual: true, book: true })),
  {
    id: tabari.id,
    name: tabari.name,
    short: tabari.name,
    author: tabari.author,
    died: tabari.died,
    title: tabari.title,
    arabic: tabari.arabic,
    attribution: 'Commentary',
    portrait: 'tabari',
    region: 'tabaristan',
    bilingual: true,
    book: false,
  },
].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

export const libraryWork = (id: string): LibraryWork | undefined => libraryWorks.find((w) => w.id === id);

/** Where a commentary opens: its title page, or its first surah when it has none. */
export const workHref = (work: LibraryWork): string | null =>
  work.book ? bookHref(work.id) : (surahEntries(work.id).find((entry) => entry.state === 'available')?.href ?? null);
export const surahPageHref = (workId: string, surah: number): string => `/projects/tafsir/${workId}/${surah}/`;
export const versePageHref = (workId: string, surah: number, verse: number | string): string =>
  workId === kashshaf.id ? kashshafVerseHref(surah, Number(verse)) : bookText(workId) ? verseHref(workId, surah, Number(verse)) : `/projects/tafsir/${workId}/${surah}/${verse}/`;

const count = (n: number, word: string): string => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

interface Held {
  words: number;
  note: string;
}

/* What each work has for a surah, by surah number. */
function held(workId: string): Map<number, Held> {
  if (workId === tabari.id) {
    return new Map([...tabari.imported.values()].map((s) => [s.n, { words: s.words, note: `${count(s.ayahs, 'verse')} · ${count(s.words, 'word')}` }]));
  }
  if (bookText(workId)) {
    const book = loadTafsirBook(workId);
    return new Map(book.surahs.map((surah) => {
      const verses = versesOf(book, surah.n).length;
      return [surah.n, { words: surahWords(surah), note: `${count(surah.reports.length, 'report')}${verses ? ` · ${count(verses, 'verse')}` : ''}` }];
    }));
  }
  if (workId === kashshaf.id) {
    return new Map(kashshaf.surahs.map((surah) => [surah.n, { words: surah.words, note: `${count(surah.spans.length, 'passage')} · ${count(surah.words, 'word')}` }]));
  }
  throw new Error(`Tafsir library: there is no commentary ${workId}.`);
}

// Every verse page links across the same editions and their input is fixed for the build.
const entriesByWork = new Map<string, readonly SurahEntry[]>();

/** Every surah of the Qur'an for one commentary: what it has, or why it has nothing. */
export function surahEntries(workId: string): readonly SurahEntry[] {
  const cached = entriesByWork.get(workId);
  if (cached) return cached;

  const has = held(workId);
  const logs = [...has.values()].map((h) => Math.log(Math.max(h.words, 1)));
  const low = Math.min(...logs);
  const span = Math.max(...logs) - low || 1;
  const entries = names.map((s): SurahEntry => {
    const h = has.get(s.n);
    if (h) {
      const level = Math.min(LEVELS, 1 + Math.floor(((Math.log(Math.max(h.words, 1)) - low) / span) * LEVELS));
      return { ...s, state: 'available' as const, words: h.words, level, href: surahPageHref(workId, s.n), note: h.note };
    }
    const waiting = workId === tabari.id;
    return {
      ...s,
      state: waiting ? ('pending' as const) : ('none' as const),
      words: 0,
      level: 0,
      href: null,
      note: waiting ? 'Translation in progress' : 'No commentary in the edition',
    };
  });
  entriesByWork.set(workId, entries);
  return entries;
}
