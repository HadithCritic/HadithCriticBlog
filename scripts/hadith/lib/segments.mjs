/**
 * Divide a record's full text into its chain, its wording and the remarks
 * around them.
 *
 * The reviewed files give each record twice: whole (full_text_ar, full_text_en)
 * and taken apart (isnad_ar, matn_ar and so on). The whole text is the one that
 * is kept. The parts only say where to cut it, so joining the cuts gives the
 * whole text back and nothing can be lost between two columns.
 */

/** The columns a record is taken apart into, and what each one is called here. */
const COLUMNS = [
  ['isnad', 'isnad'], ['matn', 'matn'],
  ['secondary_isnad', 'isnad'], ['secondary_matn', 'matn'],
  ['tertiary_isnad', 'isnad'], ['tertiary_matn', 'matn'],
  ['compiler_commentary', 'compiler'], ['commentary', 'remark'],
];

/** A page break of the printed edition, as the files mark it. */
export const PAGE_MARK = /⦗\s*(?:ص:|p\.)?\s*([\d٠-٩]+)\s*⦘|\[\s*(?:p\.|Page)\s*(\d+)\s*\]/g;

/* Formulas one copy of the text writes out, abbreviates or leaves off. */
const FORMULAS = /ﷺ|صلىاللهعليهوسلم|رضياللهعنه(?:ما|م|ا)?/g;
const OPENERS = new Set([...'«“‘([{⦗﴿']);
const STRAIGHT_QUOTES = new Set(['"', "'"]);

export const clean = (text) => (text ?? '')
  .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
  .replace(/\*\*/g, '')
  .replace(/[^\S\n]+/g, ' ')
  .replace(/ ?\n ?/g, '\n')
  .trim();

/** Letters and digits alone, each with its place in the text it came from. */
function letters(text) {
  const masked = text.replace(PAGE_MARK, (mark) => ' '.repeat(mark.length));
  const all = [...masked.matchAll(/[\p{L}\p{N}]/gu)].map((match) => ({ char: match[0], at: match.index, size: match[0].length }));
  const string = all.map((item) => item.char).join('');
  /* A few letters outside the basic plane would shift the offsets below. */
  if (string.length !== all.length) return { string, places: all };
  const dropped = new Set();
  for (const match of string.matchAll(FORMULAS)) {
    let length = match[0].length;
    // A pronoun ending belongs to the honorific only within its own word.
    // The old letter-only regex consumed the first m of such phrases as مثله.
    const base = 'رضياللهعنه';
    if (match[0].startsWith(base)) {
      for (let i = base.length; i < length; i += 1) {
        const previous = all[match.index + i - 1];
        const next = all[match.index + i];
        if (/[\s\p{P}\p{S}]/u.test(masked.slice(previous.at + previous.size, next.at))) {
          length = i; break;
        }
      }
    }
    for (let i = 0; i < length; i += 1) dropped.add(match.index + i);
  }
  const kept = all.filter((_, index) => !dropped.has(index));
  return { string: kept.map((item) => item.char).join(''), places: kept };
}

/** Mark which column each letter of the text belongs to. */
function assignOwners(whole, columns) {
  const owners = new Array(whole.string.length).fill(null);
  const waiting = columns.filter((column) => column.letters.length > 0)
    .sort((a, b) => b.letters.length - a.letters.length);
  const unplaced = new Set(waiting);

  const claim = (column, indexes) => {
    for (const index of indexes) owners[index] = column.name;
    unplaced.delete(column);
  };
  const place = (column) => {
    for (let from = whole.string.indexOf(column.letters); from !== -1; from = whole.string.indexOf(column.letters, from + 1)) {
      const run = Array.from({ length: column.letters.length }, (_, i) => from + i);
      if (run.every((index) => owners[index] === null)) return run;
    }
    /* A remark set inside this part divides it: look again in what is left. */
    const free = owners.flatMap((owner, index) => (owner === null ? [index] : []));
    const at = free.map((index) => whole.string[index]).join('').indexOf(column.letters);
    return at === -1 ? null : free.slice(at, at + column.letters.length);
  };

  for (let progress = true; progress && unplaced.size > 0;) {
    progress = false;
    for (const column of waiting.filter((item) => unplaced.has(item))) {
      const run = place(column);
      if (run) { claim(column, run); progress = true; }
    }
  }
  const lost = [...unplaced].filter((column) => !whole.string.includes(column.letters)).map((column) => column.name);
  return { owners, lost };
}

/** Where a part begins, taking in the quotation mark or bracket before it. */
function startOf(text, at) {
  let start = at;
  while (start > 0) {
    const before = text[start - 1];
    const opensQuote = STRAIGHT_QUOTES.has(before) && (start === 1 || /\s/.test(text[start - 2]));
    if (!OPENERS.has(before) && !opensQuote) break;
    start -= 1;
  }
  return start;
}

/* Some chains are given with a "He said:" before them that the text has not got. */
const OPENING = /^[^:]{1,40} said: /;

/** One language of a record: its text cut into typed parts, in reading order. */
export function cutText(row, language, { keepNumber = false } = {}) {
  const text = clean(row[`full_text_${language}`]);
  const whole = letters(text);
  const columns = COLUMNS.map(([column, type]) => {
    const value = clean(row[`${column}_${language}`]);
    const own = letters(value).string;
    const bare = type === 'isnad' && !whole.string.includes(own) ? letters(value.replace(OPENING, '')).string : own;
    return { name: column, type, letters: whole.string.includes(bare) ? bare : own };
  });
  const typeOf = new Map(columns.map((column) => [column.name, column.type]));
  const { owners, lost } = assignOwners(whole, columns);

  const cuts = [];
  owners.forEach((owner, index) => {
    if (index === 0 || owner !== owners[index - 1]) cuts.push({ column: owner, type: owner ? typeOf.get(owner) : 'text', at: whole.places[index].at });
  });
  const parts = cuts.map((cut, index) => {
    const start = index === 0 ? 0 : startOf(text, cut.at);
    const end = index === cuts.length - 1 ? text.length : startOf(text, cuts[index + 1].at);
    return { type: cut.type, column: cut.column, text: text.slice(start, end).trim() };
  });
  return { text, parts: keepNumber ? parts : withoutOwnNumber(parts, row.hadith_no), lost };
}

/* Some records repeat their own number at the head of the text ("12 - "). */
function withoutOwnNumber(parts, number) {
  const [first, ...rest] = parts;
  const isNumber = first?.type === 'text' && rest.length > 0 && first.text.replace(/[\s.:–-]+$/, '') === number;
  return isNumber ? rest : parts;
}

const wordsOf = (text) => clean(text).replace(/[^\p{L}\p{N}\s]+/gu, '').toLowerCase().split(/\s+/).filter(Boolean);

/** Whether a text has most of a column's wording, though not letter for letter. */
function hasWording(text, column) {
  const whole = wordsOf(text).join(' ');
  const words = wordsOf(column);
  const found = words.filter((_, index) => whole.includes(words.slice(index, index + 2).join(' '))).length;
  return found >= words.length * 0.6;
}

/** Remarks a file gives beside the text and not in it. They follow the text. */
function remarksApart(row, ar, en) {
  return COLUMNS
    .filter(([column, type]) => (type === 'compiler' || type === 'remark')
      && ar.lost.includes(column) && en.lost.includes(column) && !hasWording(ar.text, row[`${column}_ar`]))
    .map(([column, type]) => ({ column, type, ar: clean(row[`${column}_ar`]), en: clean(row[`${column}_en`]) }));
}

/**
 * The parts of a record in both languages, paired. Where the two languages do
 * not divide the same way, or a column is not in the text it was taken from,
 * the record is given whole, as one part.
 */
export function pairedParts(row) {
  const ar = cutText(row, 'ar');
  const en = cutText(row, 'en');
  const matched = ar.parts.length === en.parts.length && ar.parts.every((part, index) => part.type === en.parts[index].type);
  const apart = remarksApart(row, ar, en);
  const inText = (column) => !apart.some((remark) => remark.column === column);
  const after = apart.map(({ type, ar: arabic, en: english }) => ({ type, ar: arabic, en: english }));
  if (matched && !ar.lost.some(inText) && !en.lost.some(inText)) {
    return { parts: [...ar.parts.map((part, index) => ({ type: part.type, ar: part.text, en: en.parts[index].text })), ...after], whole: false };
  }
  return { parts: [{ type: 'text', ar: ar.text, en: en.text }, ...after], whole: true };
}
