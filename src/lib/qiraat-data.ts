/* The Atlas data as the pages use it, at build time: each surah's variants with
   its names, and the counts printed on the front page. */
import rasmEntries from '../data/quran/qiraat-rasm.json';
import quranVerses from '../data/quran/quran-verses.json';
import suraNames from '../data/quran/quran-sura-names.json';
import { SURA_MEANINGS } from '../data/quran/quran-sura-meanings';
import { CENTERS, READERS, TIERS, type Tier } from '../data/quran/qiraat-readers';
import { EVERYTHING, matchWord, surahHref, type VariantSurah, type VariantVerse, type VariantWord } from './qiraat';
import { englishFor, followsVerse, senseOf, typeOf, type EnglishSurah, type VariantType, type WordEnglish, type WordSense } from './qiraat-english';
import { hasRasm, rasmFor, type RasmEntry, type RasmFilter, type WordRasm } from './qiraat-rasm';

export { surahHref };

export interface AtlasWord extends VariantWord {
  english: WordEnglish;
  /** What its forms change. */
  sense: WordSense;
  /** Where its forms differ in the skeletal text. */
  rasm?: WordRasm;
}

export interface AtlasVerse extends VariantVerse {
  words: AtlasWord[];
}

export interface AtlasVariants extends VariantSurah {
  verses: AtlasVerse[];
}

export interface AtlasSurah {
  n: number;
  ar: string;
  latin: string;
  meaning: string;
  /** Verses in the surah. */
  length: number;
  /** Verses, words and forms with a recorded difference: 0 where there is none. */
  verses: number;
  words: number;
  readings: number;
  /** 1 to 4 by how many words differ, 0 for none. */
  level: number;
}

const files = import.meta.glob<VariantSurah>('../data/quran/qiraat/*.json', { eager: true, import: 'default' });
const englishFiles = import.meta.glob<EnglishSurah>('../data/quran/qiraat-english/*.json', { eager: true, import: 'default' });
const english = new Map(Object.values(englishFiles).map((file) => [file.surah, file.words]));

const rasm = rasmEntries as Record<string, RasmEntry>;

const withNotes = (file: VariantSurah): AtlasVariants => ({
  ...file,
  verses: file.verses.map((verse) => ({
    ...verse,
    words: verse.words.map((word) => {
      const place = `${verse.v}:${word.at[0]}`;
      const forms = word.readings.map((reading) => reading.latin);
      const ref = `${file.surah}:${place}`;
      const said = englishFor(english.get(file.surah)?.[place], forms, ref);
      return { ...word, english: said, sense: senseOf(said, forms.length), rasm: rasmFor(rasm[ref], forms, ref) };
    }),
  })),
});

const variants = new Map(Object.values(files).map((file) => [file.surah, withNotes(file)]));
if (!variants.size) throw new Error("Qira'at: no surah files were found in src/data/quran/qiraat.");

const LEVELS = [10, 25, 50];
const levelOf = (words: number): number => (words ? 1 + LEVELS.filter((bound) => words > bound).length : 0);

export const atlasSurahs: AtlasSurah[] = (suraNames as { n: number; ar: string; latin: string; verses: number }[]).map((name) => {
  const verses = variants.get(name.n)?.verses ?? [];
  const words = verses.flatMap((verse) => verse.words);
  return {
    n: name.n,
    ar: name.ar,
    latin: name.latin,
    meaning: SURA_MEANINGS[name.n - 1],
    length: name.verses,
    verses: verses.length,
    words: words.length,
    readings: words.reduce((sum, word) => sum + word.readings.length, 0),
    level: levelOf(words.length),
  };
});

export const openSurahs = atlasSurahs.filter((surah) => surah.words > 0);

export function variantsOf(n: number): AtlasVariants {
  const file = variants.get(n);
  if (!file) throw new Error(`Qira'at: surah ${n} has no recorded differences to show.`);
  return file;
}

/** One word of the Qur'an by its verse and place in it, for the figures. */
export function variantAt(surah: number, verse: number, place: number): AtlasWord {
  const word = variantsOf(surah).verses.find((entry) => entry.v === verse)?.words.find((entry) => entry.at[0] === place);
  if (!word) throw new Error(`Qira'at: ${surah}:${verse} has no variant at word ${place}.`);
  return word;
}

const allWords = [...variants.values()].flatMap((surah) => surah.verses.flatMap((verse) => verse.words));

export const atlasTotals = {
  surahs: openSurahs.length,
  verses: openSurahs.reduce((sum, surah) => sum + surah.verses, 0),
  words: allWords.length,
  readings: allWords.reduce((sum, word) => sum + word.readings.length, 0),
  transmitters: READERS.reduce((sum, reader) => sum + reader.transmitters.length, 0),
};

/** How many words each type of variant has. */
export const typeCount = (type: VariantType): number => allWords.filter((word) => typeOf(word.sense) === type).length;

const translations = quranVerses as Record<string, { en: string } | undefined>;

/** Words whose English is closer to the Arabic than the translation of their verse. */
export const closerCount = [...variants.values()].reduce((sum, { surah, verses }) => sum + verses.reduce((count, { v, words }) => {
  const verse = translations[`${surah}:${v}`]?.en;
  return verse ? count + words.filter((word) => !followsVerse(word.english.en, word.printed, verse)).length : count;
}, 0), 0);

/** How many words each choice of the skeletal text filter keeps. */
export const rasmCount = (filter: RasmFilter): number => allWords.filter((word) => hasRasm(word.rasm, filter)).length;

/** The five centers with their readers, and the words in which each reader differs from the printed text. */
export const atlasCenters = CENTERS.map((center) => ({
  ...center,
  readers: READERS.filter((reader) => reader.center === center.id).map((reader) => ({
    ...reader,
    departures: allWords.filter((word) => matchWord(word, { ...EVERYTHING, who: reader.id })).length,
  })),
}));

/** The tiers the data uses, with how many forms each holds. */
export const atlasTiers: Array<Tier & { readings: number }> = TIERS.map((tier) => ({
  ...tier,
  readings: allWords.reduce((sum, word) => sum + word.readings.filter((reading) => reading.tier === tier.id).length, 0),
})).filter((tier) => tier.readings > 0);
