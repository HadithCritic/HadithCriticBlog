/** Printed pages, with a volume carried forward across a comma when omitted. */
export function printedPages(cite: string): Array<{ volume: number; first: number; last: number }> {
  let volume = 0;
  return cite.split(',').map((part) => {
    const [, book, from, to = from] = part.trim().match(/^(?:(\d+):)?(\d+)(?:[–-](\d+))?$/) ?? [];
    if (book) volume = Number(book);
    const first = Number(from);
    const last = Number(to);
    if (!volume || !first || last < first) throw new Error(`Qira'at: "${cite}" is not a volume and page citation.`);
    return { volume, first, last };
  });
}

export function pageLabel({ volume, first, last }: ReturnType<typeof printedPages>[number]): string {
  return `vol. ${volume}, ${first === last ? `p. ${first}` : `pp. ${first}–${last}`}`;
}

/* Shamela numbers the printed pages of the al-Ḍabbāʿ edition across both volumes. */
const PAGES_BEFORE: Record<number, number> = { 1: 8, 2: 498 };

export function nashrReferences(cite: string): Array<{ text: string; href: string }> {
  return printedPages(cite).map((pages) => {
    const offset = PAGES_BEFORE[pages.volume];
    if (offset === undefined) throw new Error(`Qira'at: "${cite}" is not a volume and page of al-Nashr (al-Ḍabbāʿ).`);
    return { text: pageLabel(pages), href: `https://shamela.ws/book/22642/${offset + pages.first}` };
  });
}

/** The citation target uses Tanzil Simple word positions within the verse. */
export function wordAnchor(verse: number, [first, last]: readonly [number, number]): string {
  return `v${verse}-w${first}${last === first ? '' : `-${last}`}`;
}
