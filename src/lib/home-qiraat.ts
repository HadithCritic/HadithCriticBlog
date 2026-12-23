/* The front page's Qira'at Atlas figures: a few words of the Qur'an in each form
   the ten readers have for them, and how many words each reader has
   differently from the printed text. Everything is read from the Atlas data.
   Build time only; a word the Atlas does not have fails the build. */
import { FEATURED_WORDS, type FeaturedWord } from '../data/site/home-qiraat';
import type { CenterId } from '../data/quran/qiraat-readers';
import { holdersOf, type HolderGroup } from './qiraat';
import { followsVerse } from './qiraat-english';
import { atlasCenters, atlasSurahs, atlasTotals, surahHref, variantAt, variantsOf } from './qiraat-data';

export interface WordForm {
  ar: string;
  latin: string;
  /** The form's place among the word's readings, for its English. */
  form: number;
  /** One mark for each of the twenty transmitters. */
  who: string;
  holders: HolderGroup[];
}

export interface WordFigure {
  id: string;
  ref: string;
  surahName: string;
  /** The word as the printed text has it. */
  word: string;
  before: string;
  after: string;
  /** The translation of the phrase. */
  phraseEnglish: string;
  /** The forms are worded closer to the Arabic than the phrase's translation. */
  apart: boolean;
  turnsOn: string;
  /** The English of all the forms, with a slot where they differ. */
  english: string;
  forms: WordForm[];
  href: string;
}

export interface ReaderFigure {
  id: string;
  name: string;
  /** Words this reader has differently from the printed text. */
  words: number;
  /** 0 to 1 against the reader with the most. */
  share: number;
}

export interface CenterFigure {
  id: CenterId;
  name: string;
  ar: string;
  readers: ReaderFigure[];
}

export interface QiraatFigure {
  words: WordFigure[];
  centers: CenterFigure[];
  totals: { words: number; verses: number; readers: number; transmitters: number };
}

const fail = (message: string): never => {
  throw new Error(`Front page qira'at: ${message}`);
};

function wordFigure(featured: FeaturedWord): WordFigure {
  const { surah, verse, place, phrase, turnsOn, english } = featured;
  const ref = `${surah}:${verse}`;
  const variant = variantAt(surah, verse, place);
  const text = variantsOf(surah).verses.find((entry) => entry.v === verse)?.text.split(' ') ?? [];
  if (phrase[0] > variant.at[0] || phrase[1] < variant.at[1] || phrase[1] > text.length) {
    fail(`the phrase of ${ref} does not hold its word.`);
  }
  const words = (from: number, to: number): string => text.slice(from - 1, to).join(' ');
  return {
    id: `${surah}-${verse}`,
    ref,
    surahName: atlasSurahs[surah - 1].latin,
    word: variant.readings[variant.printed].form,
    before: words(phrase[0], variant.at[0] - 1),
    after: words(variant.at[1] + 1, phrase[1]),
    phraseEnglish: english,
    apart: !followsVerse(variant.english.en, variant.printed, english),
    turnsOn,
    english: variant.english.en,
    /* The printed form first, as the Atlas lists them. */
    forms: [variant.printed, ...variant.readings.keys().filter((index) => index !== variant.printed)].map((index) => {
      const reading = variant.readings[index];
      return {
        ar: reading.form,
        latin: reading.latin,
        form: index,
        who: reading.who,
        holders: holdersOf(reading),
      };
    }),
    href: surahHref(surah, verse),
  };
}

export function qiraatFigure(): QiraatFigure {
  const most = Math.max(...atlasCenters.flatMap((center) => center.readers.map((reader) => reader.departures)));
  const centers = atlasCenters.map(({ id, name, ar, readers }) => ({
    id,
    name,
    ar,
    readers: readers.map((reader) => ({
      id: reader.id,
      name: reader.name.replace(' al-ʿĀshir', ''),
      words: reader.departures,
      share: reader.departures / most,
    })),
  }));
  return {
    words: FEATURED_WORDS.map(wordFigure),
    centers,
    totals: {
      words: atlasTotals.words,
      verses: atlasTotals.verses,
      readers: centers.reduce((total, center) => total + center.readers.length, 0),
      transmitters: atlasTotals.transmitters,
    },
  };
}
