/* The English of the Atlas's readings. Each word has one sentence for all of
   its forms, with a slot wherever a form changes the meaning:
   "{Master|King} of the Day of Judgment". A slot lists the wording of
   each form in the order of the word's readings, so the rest of the sentence
   cannot differ from form to form, and the slots are what is highlighted.
   The sentence is a piece of the verse translation the site uses, Rashad
   Khalifa's, as the printed text's form has it. It departs from it only where
   that translation does not show what the forms differ in (followsVerse).
   They also sort the words into types: where a slot changes the English, where
   the forms differ in grammar or word form, and where they differ in sound.
   The sentences are in src/data/quran/qiraat-english/<surah>.json, apart from
   the readings because build-qiraat-data.mjs writes those anew. No DOM and no
   file access, so the pages, the page script and the tests share it. */

/** What a variant changes: the English; the grammar or the pattern of the word; or how it is pronounced. */
export type VariantType = 'meaning' | 'form' | 'sound';
export type TypeFilter = '' | VariantType;

export const TYPE_FILTERS: Array<{ id: TypeFilter; name: string }> = [
  { id: '', name: 'All types' },
  { id: 'meaning', name: 'Meaning' },
  { id: 'form', name: 'Grammar or word form' },
  { id: 'sound', name: 'Pronunciation only' },
];

export interface WordSense {
  /** The English each form belongs to, a digit for each in the order of the word's readings. */
  says: string;
  /** What separates forms with the same English. */
  same: Exclude<VariantType, 'meaning'>;
}

export interface WordEnglish {
  en: string;
  /** The forms differ in pronunciation only. */
  sound?: true;
  /** What separates the forms where the English cannot show it. */
  note?: string;
  /** In a word with slots, what separates the forms that still share their English. */
  same?: Exclude<VariantType, 'meaning'>;
}

export interface EnglishEntry extends WordEnglish {
  /** The transliterations the sentence was written for, in the order of its slots. */
  forms: string[];
}

export interface EnglishSurah {
  surah: number;
  /** By verse and place in it, "86:10". */
  words: Record<string, EnglishEntry>;
}

export interface EnglishPart {
  text: string;
  /** Whether this is what the form changes. */
  mark: boolean;
}

const SLOT = /\{([^{}]*)\}/;
/** Spaces, stops and quotation marks at the edge of a slot, which stay outside the highlight. */
const EDGES = /^([\s,.:;!?“”‘]*)(.*?)([\s,.:;!?“”]*)$/su;

/** The wordings of each slot in a sentence, form by form. */
export const slotsOf = (en: string): string[][] =>
  en.split(SLOT).flatMap((piece, i) => (i % 2 ? [piece.split('|')] : []));

/** A form's sentence, cut into its plain and its highlighted parts. */
export function englishParts(en: string, form: number): EnglishPart[] {
  const parts = en.split(SLOT).flatMap((piece, i): EnglishPart[] => {
    if (i % 2 === 0) return [{ text: piece, mark: false }];
    const [, before, words, after] = (piece.split('|')[form] ?? '').match(EDGES) ?? ['', '', '', ''];
    return [{ text: before, mark: false }, { text: words, mark: true }, { text: after, mark: false }];
  });
  return parts.filter((part) => part.text).reduce<EnglishPart[]>((joined, part) => {
    const last = joined.at(-1);
    return last && last.mark === part.mark
      ? [...joined.slice(0, -1), { text: last.text + part.text, mark: part.mark }]
      : [...joined, part];
  }, []);
}

const plain = (text: string): string =>
  text.toLowerCase().replace(/\(\d+\)/g, '').replace(/[\u2013\u2014]/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean).join(' ');

/** Whether the sentence of the printed text's form is a piece of the verse's translation, case and stops aside. */
export function followsVerse(en: string, printed: number, verse: string): boolean {
  const line = plain(englishParts(en, printed).map((part) => part.text).join(''));
  const within = ` ${plain(verse)} `;
  return within.includes(` ${line} `) || within.includes(` ${line.replace(/^(and|but|so) /, '')} `);
}

/** Said of a word whose English is not taken from the verse's translation. */
export const APART_NOTE = 'Worded closer to the Arabic than the translation of the verse.';

/** What a word's forms change, from its English. */
export function senseOf(english: WordEnglish, forms: number): WordSense {
  const slots = slotsOf(english.en);
  const wordings = Array.from({ length: forms }, (_, form) => slots.map((slot) => slot[form]).join('|'));
  const kinds = [...new Set(wordings)];
  return { says: wordings.map((wording) => kinds.indexOf(wording)).join(''), same: english.same ?? (english.sound ? 'sound' : 'form') };
}

/** The type of the difference between two forms. */
export const typeBetween = (sense: WordSense, a: number, b: number): VariantType => (sense.says[a] === sense.says[b] ? sense.same : 'meaning');

/** The type of a word: the most that any of its forms changes. */
export const typeOf = (sense: WordSense): VariantType => (new Set(sense.says).size > 1 ? 'meaning' : sense.same);

/** A word's English, or an error where it was not written for these forms in this order. */
export function englishFor(entry: EnglishEntry | undefined, forms: string[], ref: string): WordEnglish {
  if (!entry) throw new Error(`Qira'at: ${ref} has no English.`);
  if (entry.forms.join('|') !== forms.join('|')) {
    throw new Error(`Qira'at: the English of ${ref} is for ${entry.forms.join(', ')}, but its forms are ${forms.join(', ')}.`);
  }
  const { en, sound, note, same } = entry;
  return { en, ...(sound ? { sound } : {}), ...(note ? { note } : {}), ...(same ? { same } : {}) };
}
