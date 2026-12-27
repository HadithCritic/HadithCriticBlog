/* The text of al-Kashshāf as he argues it, without the breaks of the printed page. Build time only. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { escapeHtml } from './tafsir-book.ts';

export interface Pair { ar: string; en: string }

/** A paragraph in Arabic and English, and the words of the verse it opens on where it takes some up. */
export type Paragraph = [ar: string, en: string, phrase?: string];

export type NoteWriter = 'munayyir' | 'marzuqi' | 'hadith' | 'unsigned' | 'print';

export interface Note extends Pair {
  /** The printed page, and the number it has there: the edition numbers each page's notes anew. */
  p: number;
  n: number;
  by: NoteWriter;
}

export interface Passage {
  from: number;
  to: number;
  v: number;
  p: number;
  pEnd?: number;
  /** The verses it opens with; missing where the English does not show where they end. */
  verses?: Pair;
  t: Paragraph[];
  notes?: Note[];
}

export interface Prose { p?: number; t: Paragraph[]; notes?: Note[] }

export interface SurahText {
  n: number;
  /** What he says of the surah before its first verse. */
  opening: Prose;
  passages: Passage[];
  /** His closing prayer. */
  end?: Prose;
  /** Notes whose place in the text is not known. */
  loose?: Note[];
}

const read = (file: string): unknown => JSON.parse(readFileSync(resolve('src/data/tafsir/zamakhshari', file), 'utf8'));

let last: SurahText | undefined;
export function loadSurahText(n: number): SurahText {
  if (last?.n !== n) last = read(`surahs/${String(n).padStart(3, '0')}.json`) as SurahText;
  return last;
}

export const loadPreface = (): Prose => read('preface.json') as Prose;

export const NOTE_WRITERS: Record<NoteWriter, string> = {
  munayyir: 'Ibn al-Munayyir',
  marzuqi: 'Muḥammad ʿUlyān al-Marzūqī',
  hadith: 'On the hadith',
  unsigned: 'Unsigned',
  print: 'From the 1947 printing',
};

export const verseTitle = (from: number, to: number): string => (from === to ? `Verse ${from}` : `Verses ${from}–${to}`);

/* ── Markup ──────────────────────────────────────────────────────── */

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arabicNumber = (value: number | string): string => String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);

/* His own form of argument: "If you ask: … I answer: …". */
const ASK_AR = /ف[إا]ن قلت|(?<![\u0621-\u064a])قلت(?=\s*:)/g;
const ASK_EN = /\b[Ii]f you (?:ask|say)\b|\bI (?:say|answer|reply)(?=[:,])/g;
const VERSE_AR = /\((\d{1,3})\)/g;

const ask = (html: string, pattern: RegExp): string => html.replace(pattern, '<b class="tk-ask">$&</b>');
/* The ornate parentheses do not mirror, so each language opens with its own. */
const english = (text: string): string =>
  ask(escapeHtml(text), ASK_EN).replace(/\{([^{}]*)\}/g, '<q>\uFD3E$1\uFD3F</q>').replace(/\*([^*\n]+)\*/g, '<i>$1</i>');
const arabic = (text: string): string => ask(escapeHtml(text), ASK_AR);

export const paragraphs = (html: string): string => html.split('\n\n').map((piece) => `<p>${piece}</p>`).join('');

/** The verses at the head of a passage, their numbers in the Arabic in its own figures. */
export const versesHtml = ({ ar, en }: Pair): Pair => ({
  ar: escapeHtml(ar).replace(VERSE_AR, (_, verse: string) => `<span class="tk-n">﴿${arabicNumber(verse)}﴾</span>`),
  en: english(en).replace(/\n\n/g, ' '),
});

export const isQuestion = ([ar]: Paragraph): boolean => /^ف[إا]ن قلت/.test(ar);

export const noteId = (note: { p: number; n: number }): string => `n${note.p}-${note.n}`;

/** The number each note has here: one count through a passage, where the edition begins again on every page. */
export function noteNumbers(notes: Note[]): Map<string, number> {
  return new Map(notes.filter((note) => note.n > 0).map((note, index) => [noteId(note), index + 1]));
}

/* A note's mark carries its printed page and number, «125-1» or [125-1]. One left as «2» has no note in the edition's text.
   A mark sits close on the word before it, and a stop close on the mark. */
const MARK_AR = /\s*«(\d+-\d+)»(?:\s+(?=[؟،؛:.!»)]))?/g;
const MARK_EN = /\s*\[(\d+-\d+)\]/g;
const MARK_LOST = /\s*«\d+»/g;

/** One paragraph in both languages, its note marks linked to their notes under the numbers they have here. */
export function paragraphHtml([ar, en]: Paragraph, numbers: ReadonlyMap<string, number>): Pair {
  const link = (id: string, show: (n: number) => string): string => {
    const n = numbers.get(`n${id}`);
    return n ? `<a class="tk-ref" href="#n${id}" data-hx-pop="Note ${n}" aria-label="Note ${n}">${show(n)}</a>` : '';
  };
  return {
    ar: arabic(ar.replace(MARK_LOST, '')).replace(MARK_AR, (_, id: string) => link(id, arabicNumber)),
    en: english(en.replace(MARK_LOST, '')).replace(MARK_EN, (_, id: string) => link(id, String)),
  };
}

export const noteHtml = (note: Pair): Pair => ({ ar: arabic(note.ar), en: english(note.en) });

/** Plain words for a quotation elsewhere: no note numbers and no marks. */
export const plainEnglish = (text: string): string => text.replace(MARK_EN, '').replace(MARK_LOST, '').replace(/[{}*]/g, '').replace(/\s+(?=[\s,.;:])/g, '').trim();
