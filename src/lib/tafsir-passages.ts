/* What a page of al-Ṭabarī says of his passages before the reader comes to
   them: the words each explains, where the edition has it and how many reports
   it hands down. Build time only. */
import { plainText, type ArabicSurah, type Passage, type Segment } from './tafsir-text.ts';

const countReports = (segments: Segment[]): number => segments.reduce((sum, segment) => sum + (segment.t === 'g' ? segment.r.length : 0), 0);

export const reportsIn = (passage: Passage): number => countReports(passage.segments);

/** The reports on each verse of a surah, those of a passage on several verses counted under each. */
export function reportsByVerse(surah: ArabicSurah, verses: number): number[] {
  const counts = Array.from({ length: verses }, () => 0);
  for (const { s, e, g } of surah.units) {
    if (s === undefined) continue;
    const reports = countReports(g);
    for (let verse = s; verse <= (e ?? s) && verse <= verses; verse += 1) counts[verse - 1] += reports;
  }
  return counts;
}

const OPENING_WORDS = 14;

/** The words a passage is about: those of the Qur'an in its heading, or the heading itself; where it has none, how it opens. */
export function passageSubject(passage: Passage): string | null {
  if (passage.title) return passage.title;
  const [first] = passage.segments;
  if (first?.t !== 'h') {
    const opening = passage.segments.flatMap((segment) => (segment.t === 'c' || segment.t === 'v' ? [plainText(segment.x).replace(/\s+(?=[,.;:،؛])/g, '').trim()] : [])).find(Boolean);
    return opening ? `${opening.split(/\s+/).slice(0, OPENING_WORDS).join(' ')} …` : null;
  }
  const quoted = first.x.flatMap((run) => (Array.isArray(run) && run[0] === 'q' ? [plainText([run]).trim()] : []));
  return (quoted.length ? quoted.join(' … ') : plainText(first.x)).replace(/\s+/g, ' ').trim() || null;
}
