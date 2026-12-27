/* One imported text (src/data/hadith/texts/<slug>.json, written by
   scripts/hadith/import-texts.mjs) made ready for its pages: every record gets
   an address and a label, and every section a title. */

export type RecordKind = 'report' | 'continued' | 'remark' | 'prose' | 'frame';

export interface TextPart {
  /** The chain, the wording, a remark on them, or text that is not divided. */
  type: 'isnad' | 'matn' | 'remark' | 'text';
  /** Who makes the remark, where the source names them. */
  by?: string;
  ar: string;
  en: string;
}

export interface TextNote {
  by: 'edition' | 'translator';
  en?: string;
  ar?: string;
}

interface RecordFile {
  id: string;
  n?: string;
  kind: RecordKind;
  vol?: string;
  page?: string;
  parts: TextPart[];
  independentSegments?: boolean;
  notes?: TextNote[];
  sourceUrl?: string;
  citation?: string;
}

interface Heading {
  en?: string;
  ar?: string;
}

interface PrefatoryText { ar: string; en: string; position: string; citation: string }

interface SectionFile extends Heading {
  headingIds?: string[];
  prefatory?: PrefatoryText[];
  n: number;
  part?: Heading;
  records: RecordFile[];
}

export interface TextFile {
  slug: string;
  edition: { en: string; ar: string; url: string };
  sections: SectionFile[];
}

export interface TextRecord extends RecordFile {
  /** Its place in the page's address, the same whichever page it is on. */
  anchor: string;
  /** The number its edition gives it, as shown beside it. */
  label: string | null;
  notes: TextNote[];
}

export interface TextSection {
  headingIds?: string[];
  prefatory?: PrefatoryText[];
  n: number;
  /** Null where the source gives the section no title. */
  title: string | null;
  titleAr: string | null;
  /** The part or book of the work it stands in, where the work has them. */
  part: Heading | null;
  /** Whether the title is its own, and not that of the part it stands in. */
  named: boolean;
  /** Whether it is the first section of its part. */
  opensPart: boolean;
  reports: number;
  records: TextRecord[];
}

export interface HadithText extends Omit<TextFile, 'sections'> {
  sections: TextSection[];
}

/* Some editions mark a number as an addition to the copy (Arabic zāy, for zāʾid). */
const ADDED = / \(ز\)$/;

function labelOf(record: RecordFile): string | null {
  if (!record.n) return null;
  const number = record.n.replace(ADDED, ', added');
  return record.kind === 'continued' && /^\d+$/.test(record.n) ? `${number}, cont.` : number;
}

/* An address holds letters, digits and hyphens only, so any selector can name it. */
function anchorOf(record: RecordFile, taken: Map<string, number>): string {
  const base = (record.n
    ? `n${record.n.replace(ADDED, '-added').split(',')[0].toLowerCase()}`
    : `r-${record.id}`).replace(/[^\w-]+/g, '-');
  const uses = (taken.get(base) ?? 0) + 1;
  taken.set(base, uses);
  return uses === 1 ? base : `${base}-${uses}`;
}

export function prepareText(file: TextFile): HadithText {
  const taken = new Map<string, number>();
  let currentPart: string | undefined;
  const sections = file.sections.map((section): TextSection => {
    const opensPart = section.part != null && section.part.en !== currentPart;
    currentPart = section.part?.en;
    const records = section.records.map((record) => ({
      ...record,
      anchor: anchorOf(record, taken),
      label: labelOf(record),
      notes: record.notes ?? [],
    }));
    /* A part that is not divided further gives its section its own title. */
    const own: Heading = section.en ? section : section.part ?? {};
    return {
      n: section.n,
      ...(section.headingIds && { headingIds: section.headingIds }),
      ...(section.prefatory && { prefatory: section.prefatory }),
      title: own.en ?? null,
      titleAr: own.ar || null,
      named: section.en != null,
      part: section.en ? section.part ?? null : null,
      opensPart: opensPart && section.en != null,
      reports: records.filter((record) => record.kind === 'report').length,
      records,
    };
  });
  return { ...file, sections };
}

/* A page break of the printed edition, as the texts mark it in either language. */
const PAGE_BREAK = /⦗\s*(?:ص:|p\.|Page)?\s*([\d٠-٩]+)\s*⦘|\[\s*(?:ص:|p\.|Page)\s*([\d٠-٩]+)\s*\]/g;

export type Piece = { text: string } | { page: string };

/** A passage cut at its page breaks. */
export function pieces(passage: string): Piece[] {
  const out: Piece[] = [];
  let from = 0;
  for (const match of passage.matchAll(PAGE_BREAK)) {
    if (match.index > from) out.push({ text: passage.slice(from, match.index) });
    out.push({ page: match[1] ?? match[2] });
    from = match.index + match[0].length;
  }
  if (from < passage.length) out.push({ text: passage.slice(from) });
  return out;
}
