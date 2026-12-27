/* al-Ṭabarī's commentary as typed segments, in Arabic and in English, for the
   verse pages. The Arabic is src/data/tafsir/tabari/ar/ (written by
   scripts/tafsir/build-tafsir-tabari-arabic.mjs); the English of al-Fātiḥa is
   fatiha.json (build-tafsir-fatiha.mjs) and of the other surahs is surahs/
   (build-tafsir-data.mjs), brought here to the same shape. Nothing in this
   file is markup: src/components/tafsir/reader/ draws it. Build time only. */
import quranVerses from '../data/quran/quran-verses.json' with { type: 'json' };
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Block, Run as EnglishRun, TafsirSurah, TafsirUnit } from '../data/tafsir/tafsir.ts';

export type TextRun =
  | string
  /** Words of the Qur'an. */
  | ['q', string | TextRun[]]
  /** A reference to a verse: its label, surah, first and last verse. */
  | ['r', string, number, number, number]
  /** The mark of a note. */
  | ['n', number]
  /** The words a note is about, and the note. */
  | ['s', TextRun[], number | null]
  | ['i', string]
  /** Poetry inside a report. */
  | ['p', TextRun[][][]];

export interface Narration { i: TextRun[]; m: TextRun[]; by?: string }

export type Segment =
  /** A heading: what he is about to explain. */
  | { t: 'h'; x: TextRun[]; s?: 1 }
  /** His commentary; `j` where the text names him, `v` a label of who speaks. */
  | { t: 'c'; x: TextRun[]; j?: 1; v?: string }
  /** A view he reports, which the reports after it support. */
  | { t: 'v'; x: TextRun[] }
  | { t: 'g'; h?: TextRun[]; r: Narration[] }
  /** Poetry: lines of one or two hemistichs. */
  | { t: 'p'; l: TextRun[][][]; by?: string };

export interface Note { id: number; label: string; at: string; x: TextRun[] }

export interface Passage {
  key: string;
  /** The verses it treats; none for the introduction to the surah. */
  from?: number;
  to?: number;
  /** An editorial title, where there is one. */
  title?: string;
  /** Its place in the printed edition. */
  at: string;
  segments: Segment[];
}

interface ArabicUnit { id: number; s?: number; e?: number; k: 'intro' | 'lemma' | 'sub'; v: number; p: number; vEnd?: number; pEnd?: number; g: Segment[] }
interface ArabicNote { v: number; p: number; n: number; x: TextRun[] }
export interface ArabicSurah { n: number; units: ArabicUnit[]; notes: ArabicNote[] }
interface Fatiha { verses: { n: number; chapters: { title: string; g: Segment[] }[]; notes: { id: number; x: TextRun[]; at: string }[] }[] }

const DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arabicNumber = (value: number | string): string => String(value).replace(/\d/g, (digit) => DIGITS[Number(digit)]);

const read = <T>(file: string): T => JSON.parse(readFileSync(resolve('src/data/tafsir/tabari', file), 'utf8')) as T;

let lastArabic: ArabicSurah | undefined;
/** One surah of the Arabic. The last one read is kept: a surah's pages build in a run. */
export function loadArabic(n: number): ArabicSurah {
  if (lastArabic?.n !== n) lastArabic = read<ArabicSurah>(`ar/${String(n).padStart(3, '0')}.json`);
  return lastArabic;
}

let fatiha: Fatiha | undefined;
const loadFatiha = (): Fatiha => (fatiha ??= JSON.parse(JSON.stringify(read<Fatiha>('fatiha.json')), (_, value: unknown) => (typeof value === 'string' ? cleanEnglish(value) : value)) as Fatiha);

const pageRange = (v: number | string, p: number, vEnd = v, pEnd = p): string =>
  `${v}:${p}${vEnd !== v ? `–${vEnd}:${pEnd}` : pEnd !== p ? `–${pEnd}` : ''}`;

/* ── Runs ────────────────────────────────────────────────────────── */

const isPoem = (run: TextRun): run is ['p', TextRun[][][]] => Array.isArray(run) && run[0] === 'p';

/** The words of a list of runs, without the marks of notes. */
export function plainText(runs: TextRun[]): string {
  return runs.map((run) => {
    if (typeof run === 'string') return run;
    if (isPoem(run)) return ` ${run[1].flat().map(plainText).join(' ')} `;
    if (run[0] === 'n') return '';
    if (run[0] === 's') return plainText(run[1]);
    return typeof run[1] === 'string' ? run[1] : plainText(run[1] as TextRun[]);
  }).join('');
}

/** Every note a value refers to, in the order of the text. */
export function noteIds(value: unknown): number[] {
  if (Array.isArray(value)) {
    if (value[0] === 'n' && value.length === 2 && typeof value[1] === 'number') return [value[1]];
    if (value[0] === 's' && value.length === 3) return [...noteIds(value[1]), ...(value[2] === null ? [] : [value[2] as number])];
    return value.flatMap(noteIds);
  }
  return value && typeof value === 'object' ? Object.values(value).flatMap(noteIds) : [];
}

/* ── Arabic ──────────────────────────────────────────────────────── */

const arabicPassage = (unit: ArabicUnit): Passage => ({
  key: `a${unit.id}`,
  from: unit.s,
  to: unit.e,
  at: pageRange(unit.v, unit.p, unit.vEnd, unit.pEnd),
  segments: unit.g,
});

/** What he has on one verse: every passage that treats it, alone or with others. */
export const arabicPassages = (surah: ArabicSurah, verse: number): Passage[] =>
  surah.units.filter((unit) => unit.s !== undefined && unit.s <= verse && unit.e! >= verse).map(arabicPassage);

export const arabicOpening = (surah: ArabicSurah): Passage[] => surah.units.filter((unit) => unit.k === 'intro').map(arabicPassage);

export const arabicNotes = (surah: ArabicSurah, passages: Passage[]): Note[] =>
  [...new Set(passages.flatMap((passage) => noteIds(passage.segments)))].map((id) => {
    const note = surah.notes[id];
    return { id, label: arabicNumber(note.n), at: `${note.v}:${note.p}`, x: note.x };
  });

/* ── English ─────────────────────────────────────────────────────── */

/** Six passages of Sūrat Qāf's file hold only Arabic whose letters were lost in
    a PDF, still in its direction controls, and the script of its page. */
const isBroken = (block: Block): boolean => JSON.stringify(block).split('\u202b').length > 8;

/** What the imported English still carries from the pages it was taken from:
    note marks that lost their note, words quoted
    in angle brackets or braces, and stars between ayahs and half-lines. */
const cleanEnglish = (text: string): string => text
  .replace(/\ue000[^\ue001]*\ue001/g, '')
  .replace(/[\u202a-\u202e\ue000-\uf8ff\ufffd]/g, '')
  .replace(/<([^<>]+)>(?=(\w)?)/g, (_, words: string, next?: string) => `“${words}”${next ? ' ' : ''}`)
  .replace(/[{<]/g, '“')
  .replace(/[}>]/g, '”')
  .replace(/\(\*\)\s*/g, '')
  .replace(/\s*\*+\s*/g, ' ');

const englishRuns = (runs: EnglishRun[] | null | undefined): TextRun[] =>
  (runs ?? []).map((run): TextRun => {
    if (typeof run === 'string') return cleanEnglish(run);
    if (run[0] === 'r' || run[0] === 'i') return run;
    return run[0] === 'h' ? ['q', englishRuns(run[1])] : ['n', run[2]];
  });

function englishSegments(blocks: Block[]): Segment[] {
  const out: Segment[] = [];
  blocks.forEach((block, index) => {
    if (isBroken(block)) return;
    if (block.t === 'lemma') out.push({ t: 'h', x: englishRuns(block.x) });
    else if (block.t === 'p') out.push({ t: 'c', x: englishRuns(block.x), ...(block.v && { v: cleanEnglish(block.v) }) });
    else if (block.t === 'intro') {
      if (blocks[index + 1]?.t === 'report') out.push({ t: 'g', h: englishRuns(block.x), r: [] });
      else out.push({ t: 'c', x: englishRuns(block.x) });
    } else if (block.t === 'report') {
      const last = out.at(-1);
      const report = { i: englishRuns(block.c), m: englishRuns(block.m), ...(block.via && { by: cleanEnglish(block.via) }) };
      if (last?.t === 'g') last.r.push(report);
      else out.push({ t: 'g', r: [report] });
    } else if (block.t === 'quote') {
      out.push({ t: 'c', x: [['q', englishRuns(block.x)], block.sp || ' ', block.r, ...(block.tp ? [block.tp] : [])] });
    } else if (block.t === 'arg') {
      out.push({ t: 'c', x: englishRuns(block.q.x), v: block.q.l || 'Question' }, { t: 'c', x: englishRuns(block.a.x), v: block.a.l || 'Answer' });
    } else if (block.t === 'poem') {
      if (block.i?.length) out.push({ t: 'c', x: englishRuns(block.i) });
      out.push({ t: 'p', l: (block.lines ?? [block.x ?? []]).map((line) => [englishRuns(line)]) });
    }
  });
  return out;
}

function editionPages({ ed }: TafsirUnit): string {
  if (ed.print === 'en') return ed.volumes.length ? `English edition ${ed.volumes[0]}${ed.pages.length ? `:${ed.pages[0]}${ed.pages.length > 1 ? `–${ed.pages.at(-1)}` : ''}` : ''}` : '';
  const [first, last] = [ed.pages[0], ed.pages.at(-1)];
  return first && last ? pageRange(first.v, first.p, last.v, last.p) : '';
}

const englishPassage = (surah: TafsirSurah, key: number | string): Passage[] => {
  const unit = surah.units[String(key)];
  if (!unit) return [];
  const verses = unit.s === null || unit.k === 'intro' ? {} : { from: unit.s, to: unit.e ?? unit.s };
  const segments = englishSegments(unit.b);
  return segments.length ? [{ key: `e${key}`, ...verses, at: editionPages(unit), segments }] : [];
};

export interface EnglishVerse { passages: Passage[]; notes: Note[] }

/** The English on one verse. al-Fātiḥa's is divided into titled chapters by its editor. */
export function englishVerse(surah: TafsirSurah | null, verse: number, inFatiha: boolean): EnglishVerse {
  if (inFatiha) {
    const page = loadFatiha().verses[verse - 1];
    return {
      passages: page.chapters.map((chapter, index) => ({ key: `e${index}`, title: chapter.title, at: '', segments: chapter.g })),
      notes: page.notes.map((note) => ({ id: note.id, label: /n\. (\d+)/.exec(note.at)?.[1] ?? '*', at: note.at, x: note.x })),
    };
  }
  const ayah = surah?.ayahs[verse - 1];
  if (!surah || !ayah) return { passages: [], notes: [] };
  return {
    passages: ayah.u.filter((key) => !surah.intro.includes(key)).flatMap((key) => englishPassage(surah, key)),
    notes: englishNotes(surah, ayah.nt),
  };
}

const englishNotes = (surah: TafsirSurah, ids: number[]): Note[] => ids.filter((id) => surah.notes[id]).map((id) => {
  const note = surah.notes[id];
  return { id, label: String(note.n ?? '*'), at: `${note.v}${note.p ? `:${note.p}` : ''}`, x: [cleanEnglish(note.en)] };
});

export function englishOpening(surah: TafsirSurah | null): EnglishVerse {
  if (!surah) return { passages: [], notes: [] };
  const passages = surah.intro.flatMap((key) => englishPassage(surah, key));
  return { passages, notes: englishNotes(surah, [...new Set(passages.flatMap((passage) => noteIds(passage.segments)))]) };
}

/** Whether a heading quotes nothing but the verse the page already shows in full. */
export function repeatsVerse(heading: TextRun[], verse: string): boolean {
  const letters = (text: string): string => text.replace(/[^\u0621-\u064a]/g, '').replace(/[أإآٱاىيوءؤئ]/g, '').replace(/ة/g, 'ه');
  const quoted = letters(heading.map((run) => (Array.isArray(run) && run[0] === 'q' ? plainText([run]) : '')).join(''));
  const whole = letters(verse);
  return whole.length > 0 && quoted.length >= whole.length * 0.9;
}

export interface AyahText { ar: string; en: string; /** Taken from al-Ṭabarī's edition, the site's Qur'an text being without it. */ fromEdition: boolean }

/** An ayah as the reader shows it. The site's Qur'an text leaves out 9:128 and
    9:129, on which al-Ṭabarī comments; those stand as he quotes them. */
export function ayahText(surah: number, ayah: number): AyahText {
  const text = (quranVerses as Record<string, { ar: string; en: string } | undefined>)[`${surah}:${ayah}`];
  if (text) return { ...text, fromEdition: false };
  const heading = loadArabic(surah).units.find((unit) => unit.s === ayah && unit.e === ayah)?.g.find((segment) => segment.t === 'h');
  const quote = heading?.x.find((run) => Array.isArray(run) && run[0] === 'q');
  if (!quote) throw new Error(`No text for ${surah}:${ayah}`);
  return { ar: String(quote[1]).replace(/\s*\u06dd?[٠-٩]+\s*$/, '').replace(/\s*۝.*$/, ''), en: '', fromEdition: true };
}
