/**
 * Helpers for the report card (src/components/article/sources/HadithBlock.astro):
 * the short source label in its header and the links of its isnād line.
 */

export interface SourceLabel {
  /** The work or collection, e.g. "Ṣaḥīḥ al-Bukhārī". */
  work: string;
  /** The number or volume and page, e.g. "4481" or "8:362"; empty if none. */
  number: string;
}

const LOCATOR = /^(?:nos?\.\s*|vol\.\s*)?(\d[\d:/.–-]*\d|\d)(?=$|[\s.])/i;
const TRAILING_NUMBER = /^(.*?\D)\s+(?:no\.\s*)?(\d[\d:/–-]*\d|\d)\.?$/i;

/**
 * The collection and number a citation names first, for the card's header.
 * "Ṣaḥīḥ al-Bukhārī 4481" gives { work: "Ṣaḥīḥ al-Bukhārī", number: "4481" };
 * "Tārīkh Baghdād, 8:362, ed. Maʿrūf" gives { work: "Tārīkh Baghdād", number: "8:362" }.
 * Bold text in a sentence-length citation is taken as the label. Only the
 * first of several citations separated by semicolons is read.
 */
export function sourceLabel(citation: string | null | undefined): SourceLabel {
  if (!citation) return { work: '', number: '' };
  const bold = citation.match(/\*\*([^*]+)\*\*/);
  const first = (bold ? bold[1] : citation)
    .replace(/\*/g, '')
    .split(';')[0]
    .replace(/\s*\([^)]*(?:\)|$)/g, '')
    .replace(/[.:]\s*$/, '')
    .trim();

  const parts = first.split(/,\s+/);
  const at = parts.findIndex((part, i) => i > 0 && LOCATOR.test(part.trim()));
  if (at > 0) {
    const before = parts.slice(0, at).join(', ').match(TRAILING_NUMBER);
    if (before) return { work: before[1].replace(/,\s*$/, '').trim(), number: before[2] };
    return {
      work: parts.slice(0, at).join(', '),
      number: parts[at].trim().match(LOCATOR)![1],
    };
  }

  const last = parts[parts.length - 1];
  const trailing = last.match(TRAILING_NUMBER);
  if (trailing && parts.length <= 3) {
    return {
      work: [...parts.slice(0, -1), trailing[1].replace(/,\s*$/, '').trim()].join(', '),
      number: trailing[2],
    };
  }
  const label = parts.length > 2 ? parts.slice(0, 2).join(', ') : first;
  return { work: label.split(/\s+and\s+/)[0].replace(/[,.:]\s*$/, ''), number: '' };
}

/**
 * The narrators of an isnād written with arrows or angle brackets
 * ("A > B > C", "A ← B", "A → B"), in the order written; a chain written
 * as prose comes back as one item and is set as a sentence.
 */
export function isnadLinks(isnad: string | null | undefined): string[] {
  if (!isnad) return [];
  const links = isnad.split(/\s*(?:>|→|←|<)\s*/).map((link) => link.trim()).filter(Boolean);
  return links.length > 1 ? links : [isnad.trim()];
}
