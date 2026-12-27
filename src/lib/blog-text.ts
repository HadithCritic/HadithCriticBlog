/**
 * Source text for a post's own components: words and links, no design. A post
 * decides how a verse or a report looks; what it says is looked up here, so a
 * correction to the data reaches every post at once.
 */
import verses from '../data/quran/quran-verses.json' with { type: 'json' };
import { isArabicOnly } from './article-text.ts';
import { markedSourceParts, sourceRuns, type SourceRun } from './source-highlight.ts';

export interface Verse {
  /** "25:8" */
  ref: string;
  ar: string;
  en: string;
  /** The verse on WikiSubmission. */
  href: string;
}

/** One verse by reference. An unknown reference stops the build rather than printing a gap. */
export function verse(ref: string): Verse {
  const found = (verses as Record<string, { ar: string; en: string }>)[ref];
  if (!found) throw new Error(`No Qur'an text for "${ref}".`);
  return { ref, ar: found.ar, en: found.en, href: `https://wikisubmission.org/quran/${ref}` };
}

/**
 * The text cut into runs, with the given phrases marked, so a component can
 * set them its own way. Arabic is matched without its vowel marks. A phrase
 * that is not in the text stops the build, because a highlight that silently
 * disappears is hard to notice.
 */
export function runs(text: string, phrases: string[]): SourceRun[] {
  const parts = text.split(/(\s+)/).filter(Boolean);
  for (const phrase of phrases) {
    if (!markedSourceParts(parts, [phrase], isArabicOnly(text)).size) {
      throw new Error(`"${phrase}" is not in "${text.slice(0, 60)}".`);
    }
  }
  return sourceRuns(parts, markedSourceParts(parts, phrases, isArabicOnly(text)));
}
