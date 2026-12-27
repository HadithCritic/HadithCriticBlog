/* The unlisted Qur'an Variants Atlas at build time: one file to a surah,
   written by export_atlas.py of the readings database. */
import quranVerses from '../data/quran/quran-verses.json';

export type Kind = 'signs' | 'letters' | 'words' | 'added' | 'absent' | 'moved';

/** Stretches of a text, by character: [first, after the last]. */
export type Spans = Array<[number, number]>;

/** A statement of a book or a study. */
export interface Statement {
  /** The source, a key of VariantFile.sources. */
  s: string;
  who: string[];
  /** Who the source has it from: "reported by". */
  via?: string[];
  at: string;
  /** The other verse where the book says it. */
  on?: string;
  /** The page of al-Nashr at Shamela. */
  shamela?: number;
  /** What the book prints. */
  form?: string;
  /** How it describes the reading. */
  says?: string;
  remark?: string;
  unsure?: boolean;
}

/** What a manuscript has, by its letters or by an edition of it. */
export interface Copy {
  m: number;
  s: string;
  by: string;
  photo?: boolean;
  changed?: boolean;
  at?: string;
  folio?: string;
  line?: string;
  form?: string;
  letters?: string;
  unsure?: boolean;
  remark?: string;
  parallels?: Array<{ readers: string; reading: string; match: string }>;
  /** The folio by the name its transcription has, where there is one. */
  leaf?: string;
  /** There is a photograph of the folio. */
  seen?: boolean;
}

/** A folio with text of a verse: manuscript, folio, 1 where there is a photograph. */
export type Leaf = [number, string, 1?];

/** One of the ten, or one of the two transmitters with his teacher. */
export interface Canonical {
  n: string;
  /** By some routes, in pause and the like. */
  how?: string;
}

export interface Told {
  latin?: string;
  /** The words of the translation of the verse, as this reading has them. */
  en?: string;
  note?: string;
  /** The letters that differ, in `form` or in the printed words. */
  x: Spans;
  ten: Canonical[];
  /** Readers of the ten of whom another book says it, against al-Nashr: name to books. */
  also: Record<string, string[]>;
  others: string[];
  by: Statement[];
  ms: Copy[];
}

export interface Printed extends Told {
  /** All ten read as printed. */
  all?: boolean;
}

export interface Wording extends Told {
  /** The permanent number: QV surah:verse.n */
  n: number;
  /** First and last place in half steps: word 6 is 12, the gap after it 13. */
  at: [number, number];
  form: string;
  kind: Kind;
  /** The words of `en` that are not in the translation of the verse. */
  enx?: Spans;
  /** The sense is not settled. */
  unsure?: boolean;
  /** Other numbers of the verse that the same statement gives. */
  with?: number[];
}

/** A place of the verse with other readings, under the number it has in the verse. */
export interface Place {
  no: number;
  at: [number, number];
  printed: Printed;
  wordings: Wording[];
  /** Statements that name a sound or describe a reading and give no wording. */
  described: Statement[];
  slips?: Copy[];
}

/** A place where only sounds are described. */
export interface Sound {
  at: [number, number];
  wordings: [];
  described: Statement[];
}

export interface Verse {
  v: number;
  /** The folios on which it stands, those with a photograph first. */
  ms?: Leaf[];
  /** The translation in stretches; one with a number stands for that place. Empty until it is written. */
  en: Array<{ t: string; no?: number }>;
  passages: Array<Place | Sound>;
}

export interface Source {
  title: string;
  author?: string;
  edition?: string;
  died?: string;
  type: 'book' | 'study' | 'edition';
  release: 'open' | 'held';
  why: string;
}

export interface Manuscript {
  name: string;
  place: string;
  when: string;
  url: string | null;
}

export interface VariantFile {
  surah: number;
  sources: Record<string, Source>;
  manuscripts: Record<string, Manuscript>;
  verses: Verse[];
}

/** A line of the contents, counted by export_index.py. */
export interface SurahCount {
  n: number;
  verses: number;
  places: number;
  readings: number;
  outside: number;
  /** Verses with our translation. */
  english: number;
  folios: number;
  manuscripts: number;
}

const files = import.meta.glob<VariantFile>(['../data/quran/variants-held/*.json', '!**/index.json'], { import: 'default' });
const counts = import.meta.glob<SurahCount[]>('../data/quran/variants-held/index.json', { eager: true, import: 'default' });
const pathOf = (surah: number) => `../data/quran/variants-held/${surah}.json`;

/** The surahs that have a page here, in order. */
export const variantSurahs: SurahCount[] = (Object.values(counts)[0] ?? []).filter((one) => pathOf(one.n) in files);

export const loadVariants = (surah: number): Promise<VariantFile> => files[pathOf(surah)]();

export const variantsHref = (surah: number): string => `/projects/variants/${surah}/`;

const texts = quranVerses as Record<string, { ar: string } | undefined>;
// These two verses use the same Ḥafṣ text as the Atlas export's word alignment.
const atlasVerses: Record<string, string | undefined> = {
  '9:128': 'لَقَدْ جَآءَكُمْ رَسُولٌ مِّنْ أَنفُسِكُمْ عَزِيزٌ عَلَيْهِ مَا عَنِتُّمْ حَرِيصٌ عَلَيْكُم بِٱلْمُؤْمِنِينَ رَءُوفٌ رَّحِيمٌ',
  '9:129': 'فَإِن تَوَلَّوْا۟ فَقُلْ حَسْبِىَ ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ ٱلْعَرْشِ ٱلْعَظِيمِ',
};

export function arabicOf(surah: number, verse: number): string {
  const ref = `${surah}:${verse}`;
  const arabic = texts[ref]?.ar ?? atlasVerses[ref];
  if (!arabic) throw new Error(`Variants Atlas is missing Arabic for ${ref}`);
  return arabic;
}

export const isPlace = (passage: Place | Sound): passage is Place => 'no' in passage;

/** The sources by the short names of their tags, oldest book first. */
export const TAGS = [
  { id: 'al-nashr', short: 'al-Nashr', name: 'Al-Nashr (the ten readings)' },
  { id: 'nasser-2020', short: 'Nasser', name: 'Nasser (the Seven of Ibn Mujāhid)' },
  { id: 'abu-ubayd', short: 'Abū ʿUbayd', name: 'Abū ʿUbayd' },
  { id: 'ibn-abi-dawud', short: 'Ibn Abī Dāwūd', name: 'Ibn Abī Dāwūd' },
  { id: 'ibn-khalawayh', short: 'Ibn Khālawayh', name: 'Ibn Khālawayh' },
  { id: 'ibn-jinni', short: 'Ibn Jinnī', name: 'Ibn Jinnī' },
  { id: 'al-mughni', short: 'al-Nawzāwāzī', name: 'Al-Nawzāwāzī' },
  { id: 'van-putten-sidky', short: 'van Putten and Sidky', name: 'Van Putten and Sidky' },
  { id: 'manuscripts', short: 'Manuscripts', name: 'Manuscripts' },
] as const;

export const KINDS: Record<Kind, string> = {
  signs: 'Same letters, other dots or vowels',
  letters: 'Other letters',
  words: 'Other words',
  added: 'Words added',
  absent: 'Words left out',
  moved: 'Other order',
};

/** Which sources have it, by their ids. */
export const sourcesOf = (told: Pick<Told, 'by' | 'ms'>): string[] =>
  TAGS.filter((tag) => (tag.id === 'manuscripts' ? told.ms.length > 0 : told.by.some((one) => one.s === tag.id))).map((tag) => tag.id);

/** How many hues the places take in turn; the number tells them apart. */
export const hue = (no: number) => ((no - 1) % 6) + 1;

export interface Piece {
  text: string;
  marked: boolean;
}

/** A text cut at its marked stretches. */
export function cut(text: string, spans: Spans = []): Piece[] {
  const pieces: Piece[] = [];
  let at = 0;
  for (const [from, to] of spans) {
    if (from > at) pieces.push({ text: text.slice(at, from), marked: false });
    pieces.push({ text: text.slice(from, to), marked: true });
    at = to;
  }
  if (at < text.length) pieces.push({ text: text.slice(at), marked: false });
  return pieces;
}

const between = (words: string[], from: number, to: number) => words.filter((_, i) => 2 * (i + 1) >= from && 2 * (i + 1) <= to).join(' ');

/** A place between two words, where a reading adds some. */
export const isGap = (at: [number, number]) => at[0] === at[1] && at[0] % 2 === 1;

/** The printed words of a place, and those beside a reading that covers only part of it. For a gap, the words on both sides. */
export function around(words: string[], place: [number, number], at: [number, number]): { before: string; words: string; after: string } {
  const [first, last] = isGap(place) ? [place[0] - 1, place[1] + 1] : place;
  return { before: between(words, first, at[0] - 1), words: between(words, at[0], at[1]), after: between(words, at[1] + 1, last) };
}

/** The words of a place for the pop-up, surah:verse:first-last. For a gap, the words on both sides. */
export function wordsAt(surah: number, v: number, at: [number, number]): string {
  const first = isGap(at) ? (at[0] - 1) / 2 : Math.ceil(at[0] / 2);
  const last = isGap(at) ? (at[0] + 1) / 2 : Math.floor(at[1] / 2);
  return `${surah}:${v}:${first}-${last}`;
}

/** The verse cut at its places. A gap is a piece without text. */
export function versePieces(words: string[], places: Place[]): Array<{ text: string; no?: number }> {
  const pieces: Array<{ text: string; no?: number }> = [];
  words.forEach((word, i) => {
    const at = 2 * (i + 1);
    const no = places.find((one) => one.at[0] <= at && at <= one.at[1])?.no;
    const last = pieces.at(-1);
    if (last?.text && last.no === no) last.text += ` ${word}`;
    else pieces.push({ text: word, no });
    const gap = places.find((one) => one.at[0] === at + 1 && one.at[1] === at + 1);
    if (gap) pieces.push({ text: '', no: gap.no });
  });
  return pieces;
}
