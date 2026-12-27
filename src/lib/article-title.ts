/**
 * How a study's title is set at the top of its page. "Headline: Subtitle",
 * "Headline? Subtitle" and "Headline - Subtitle" become a headline and a
 * subtitle; anything else stays one headline. A part under twelve letters
 * ("Hadith: ...", "... - Polygamy") is too short to stand on its own line.
 */
export interface ArticleTitle {
  headline: string;
  /** What stood between the two parts, kept for screen readers and search. */
  joint: string;
  subtitle?: string;
  /** How much room the headline needs. */
  length: 'short' | 'medium' | 'long';
}

const PARTS = /^(.{12,}?)(\?\s+|:\s+|\s+[-–—]\s+)(.{12,})$/;

export function articleTitle(title: string): ArticleTitle {
  const parts = title.match(PARTS);
  const question = parts?.[2].startsWith('?') ?? false;
  const headline = parts ? `${parts[1]}${question ? '?' : ''}` : title;
  return {
    headline,
    joint: parts ? (question ? ' ' : parts[2]) : '',
    subtitle: parts?.[3],
    length: headline.length <= 36 ? 'short' : headline.length <= 60 ? 'medium' : 'long'
  };
}
