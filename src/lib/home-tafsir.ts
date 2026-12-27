/* One verse with what each commentary says on it, for the comparison on the
   front page and on /projects/tafsir/ (TafsirComparison.astro). Every word is
   read from the commentaries' own pages and data. Build time only. */
import { libraryWorks, versePageHref } from '../data/tafsir/tafsir-library';
import { kashshaf } from '../data/tafsir/kashshaf';
import { loadSurah, type Block } from '../data/tafsir/tafsir';
import quranVerses from '../data/quran/quran-verses.json';
import suraNames from '../data/quran/quran-sura-names.json';
import { loadSurahText, plainEnglish } from './kashshaf';
import { authorityOf, commentOf, loadTafsirBook, versesOf, wordCount } from './tafsir-book';
import { runsText } from './tafsir-render';
import { excerpt, requireCount } from './home-data-core';

/* The verse the layers stand on. All four commentaries treat it, and they do
   not agree on what "the seven" are, which is the point of showing them
   together. Any verse they all treat will build; one they do not fails. */
const FEATURED = { surah: 15, verse: 87 };
/** Longest a quotation on a layer may run, in characters. */
const QUOTE_MAX = 190;
/** Most reports quoted from one commentary. */
const QUOTES_MAX = 2;

export interface LayerQuote {
  /** Who a report is from; null where the commentator speaks in his own voice. */
  voice: string | null;
  text: string;
}

export interface TafsirLayer {
  id: string;
  name: string;
  author: string;
  died: number;
  quotes: LayerQuote[];
  /** Words of commentary on the verse, in English. */
  words: number;
  reports: number;
  href: string;
}

export interface VerseLayersFigure {
  surah: number;
  verse: number;
  surahName: string;
  ar: string;
  en: string;
  layers: TafsirLayer[];
}

const byDeath = [...libraryWorks].sort((a, b) => a.died - b.died);
const fail = (message: string): never => {
  throw new Error(`Front page tafsir: ${message}`);
};

/* Al-Zamakhsharī's own discussion, from the passage that opens with the verse. */
function kashshafLayer(work: (typeof libraryWorks)[number]): Omit<TafsirLayer, 'href'> {
  const passages = loadSurahText(FEATURED.surah).passages.filter((passage) => passage.from <= FEATURED.verse && passage.to >= FEATURED.verse);
  if (!passages.length) return fail(`${work.id} has nothing on ${FEATURED.surah}:${FEATURED.verse}. Pick a verse all four treat.`);
  const texts = passages.flatMap((passage) => passage.t.map(([, en]) => plainEnglish(en)));
  /* The passage opens on the word it explains, and its English has lost the quotation mark before it. */
  const opening = texts[0].replace(/\s+/g, ' ').replace(/^(?=[^"]+":)/, '"');
  return {
    id: work.id,
    name: work.short,
    author: work.author,
    died: work.died,
    quotes: [{ voice: null, text: excerpt(opening, QUOTE_MAX) }],
    words: texts.reduce((total, text) => total + wordCount(text), 0),
    reports: 0,
  };
}

/* Mujāhid and al-Thawrī are read as books: their reports on the verse, wherever the book has them. */
function bookLayer(work: (typeof libraryWorks)[number]): Omit<TafsirLayer, 'href'> {
  const entry = versesOf(loadTafsirBook(work.id), FEATURED.surah).find((item) => item.verse === FEATURED.verse);
  if (!entry) return fail(`${work.id} has nothing on ${FEATURED.surah}:${FEATURED.verse}. Pick a verse all four treat.`);
  const reports = entry.reports.map((placed) => placed.report);
  return {
    id: work.id,
    name: work.short,
    author: work.author,
    died: work.died,
    quotes: reports.slice(0, QUOTES_MAX).map((report) => ({
      voice: authorityOf(report),
      text: excerpt(commentOf(report), QUOTE_MAX),
    })),
    words: reports.reduce((total, report) => total + wordCount(report.en), 0),
    reports: reports.length,
  };
}

/* Al-Ṭabarī opens each verse in his own voice; the first two paragraphs set out the question. */
async function tabariLayer(work: (typeof libraryWorks)[number]): Promise<Omit<TafsirLayer, 'href'>> {
  const surah = (await loadSurah(work.id, FEATURED.surah)) ?? fail(`no al-Ṭabarī data for surah ${FEATURED.surah}.`);
  const keys = surah.ayahs[FEATURED.verse - 1]?.u ?? [];
  const units = keys.map((key) => surah.units[String(key)]).filter(Boolean);
  if (!units.length) fail(`al-Ṭabarī has nothing on ${FEATURED.surah}:${FEATURED.verse}.`);
  const blocks: Block[] = units.flatMap((unit) => unit.b);
  const opening = blocks.filter((block) => block.t === 'p').slice(0, 2).map((block) => runsText(block.x)).join(' ');
  return {
    id: work.id,
    name: work.short,
    author: work.author,
    died: work.died,
    quotes: opening ? [{ voice: null, text: excerpt(opening, QUOTE_MAX * 1.75) }] : [],
    words: units.reduce((total, unit) => total + unit.w, 0),
    reports: blocks.filter((block) => block.t === 'report').length,
  };
}

export async function verseLayers(): Promise<VerseLayersFigure> {
  const key = `${FEATURED.surah}:${FEATURED.verse}`;
  const verse = (quranVerses as Record<string, { ar: string; en: string } | undefined>)[key] ?? fail(`no text for Q ${key}.`);
  const surahName = suraNames.find((s) => s.n === FEATURED.surah)?.latin ?? fail(`no name for surah ${FEATURED.surah}.`);
  const layers = await Promise.all(
    byDeath.map(async (work) => {
      const layer = work.id === kashshaf.id ? kashshafLayer(work) : work.book ? bookLayer(work) : await tabariLayer(work);
      if (!layer.quotes.length || layer.quotes.some((quote) => !quote.text)) fail(`no passage to quote from ${work.id}.`);
      requireCount(`${work.id} words on ${key}`, layer.words);
      return { ...layer, href: versePageHref(work.id, FEATURED.surah, FEATURED.verse) };
    }),
  );
  return { ...FEATURED, surahName, ar: verse.ar, en: verse.en, layers };
}
