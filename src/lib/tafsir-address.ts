/* Addresses in the tafsir readers, and what a reader may type to reach one.
   al-Ṭabarī has a page for each verse; the others are read as books, a surah
   to a page, with a place for each verse on it. An address is built only from
   these names and whole numbers, never from text read off a page. */

export const TAFSIR_WORKS = ['mujahid', 'thawri', 'zamakhshari', 'tabari'] as const;
export type TafsirWorkId = (typeof TAFSIR_WORKS)[number];

/** The commentaries with a page for each verse. */
const BY_VERSE: readonly TafsirWorkId[] = ['tabari'];

export const asWork = (value: string | undefined): TafsirWorkId | null => TAFSIR_WORKS.find((work) => work === value) ?? null;
export const hasVersePages = (work: TafsirWorkId): boolean => BY_VERSE.includes(work);

/** A value as a positive whole number, or null. */
export function wholeNumber(value: string | undefined): number | null {
  if (!value || !/^\d{1,3}$/.test(value)) return null;
  return Number.parseInt(value, 10) || null;
}

export function readerHref(work: TafsirWorkId, surah: number, verse: number | null): string {
  const page = `/projects/tafsir/${work}/${surah}/`;
  if (verse === null) return page;
  return hasVersePages(work) ? `${page}${verse}/` : `${page}#v${verse}`;
}

/** Which commentaries have something on a surah, in a sentence. */
export function coverageNote(surah: string, verses: number, works: string[], total: number): string {
  const names = [works.slice(0, -1).join(', '), ...works.slice(-1)].filter(Boolean).join(' and ');
  const where = works.length === total ? 'every commentary covers it' : names ? `covered by ${names}` : 'no commentary covers it';
  return `${surah}, ${verses} ayahs: ${where}.`;
}

const EASTERN = '٠١٢٣٤٥٦٧٨٩';
/** "2:255", "2 255", "٢:٢٥٥" as a surah and verse; "255" as a verse of the surah on show. */
export function parseReference(typed: string, surah: number): { surah: number; verse: number } | null {
  const text = typed.trim().replace(/[٠-٩]/g, (digit) => String(EASTERN.indexOf(digit)));
  const pair = /^(\d{1,3})\s*[:.\s،/-]\s*(\d{1,3})$/.exec(text);
  if (pair) return { surah: Number(pair[1]), verse: Number(pair[2]) };
  return /^\d{1,3}$/.test(text) ? { surah, verse: Number(text) } : null;
}

/** Arabic and Latin text as it is compared in a search: no marks, one form for letters written several ways. */
export const foldSearch = (text: string): string => text
  .normalize('NFD')
  .replace(/[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06edʿʾʼ’'‘]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[\s-]+/g, ' ')
  .trim()
  .toLowerCase();
