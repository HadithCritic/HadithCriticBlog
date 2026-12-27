/* al-Zamakhsharī's al-Kashshāf (/projects/tafsir/zamakhshari/): who wrote it,
   what its pages say about themselves, and where each surah and verse is read.
   The text is in ./zamakhshari/, written by
   scripts/tafsir/build-tafsir-kashshaf.mjs; src/lib/kashshaf.ts reads it. */
import data from './zamakhshari/index.json';

export interface KashshafSurah {
  n: number;
  /** The volume it begins in. */
  v: number;
  /** Its first and last printed page. */
  p: number;
  pEnd: number;
  /** Words in English. */
  words: number;
  notes: number;
  /** How often he puts a question to himself. */
  questions: number;
  /** A figure for each passage in order: 1 where he puts a question in it. */
  asks: string;
  /** The first and last verse of each passage. */
  spans: [number, number][];
  /** The passages on each page of the site, as [first, last + 1]. */
  pages: [number, number][];
}

interface KashshafIndex {
  shamela: number;
  /** Printed pages with his text. */
  pages: number;
  surahs: KashshafSurah[];
}

const index = data as unknown as KashshafIndex;

export const kashshaf = {
  id: 'zamakhshari',
  name: 'al-Zamakhsharī',
  short: 'al-Zamakhsharī',
  author: 'Abū al-Qāsim Maḥmūd ibn ʿUmar ibn Aḥmad al-Zamakhsharī',
  died: 538,
  title: 'al-Kashshāf',
  arabic: 'الكشاف عن حقائق غوامض التنزيل',
  attribution: 'Commentary',
  blurb:
    'Maḥmūd ibn ʿUmar al-Zamakhsharī of Khwārazm (d. 538 AH) on the language of the Qur’an, much of it as questions he puts and answers. The whole book, in his order, with the Arabic beside the English.',
  painting: {
    src: '/images/tafsir/zamakhshari-kashshaf-study-scene.webp',
    width: 2172,
    height: 724,
    alt: 'A bearded scholar in a white turban writes in a book by lamplight; through the window stand a minaret and a dome under the moon.',
  },
  ...index,
};

export const kashshafSurah = (n: number): KashshafSurah => {
  const surah = kashshaf.surahs.find((item) => item.n === n);
  if (!surah) throw new Error(`al-Kashshaf has no surah ${n}.`);
  return surah;
};

export const kashshafHref = `/projects/tafsir/${kashshaf.id}/`;
export const prefaceHref = `${kashshafHref}preface/`;

/** The verse each page of a surah begins with. */
export const pageStarts = (surah: KashshafSurah): number[] => surah.pages.map(([first]) => surah.spans[first][0]);

/** A page of a surah, counted from 0: the first is the surah's own address. */
export const kashshafPageHref = (surah: KashshafSurah, page: number): string =>
  `${kashshafHref}${surah.n}/${page ? `from/${pageStarts(surah)[page]}/` : ''}`;

/** Where a verse is explained. */
export function kashshafVerseHref(n: number, verse: number): string {
  const surah = kashshafSurah(n);
  const page = pageStarts(surah).findLastIndex((start) => start <= verse);
  return `${kashshafPageHref(surah, Math.max(0, page))}#v${verse}`;
}

/** The verses he explains in a surah, in order. */
export const kashshafVerses = (surah: KashshafSurah): number[] =>
  [...new Set(surah.spans.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i)))].sort((a, b) => a - b);
