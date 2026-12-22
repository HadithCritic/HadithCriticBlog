/* Finds which words of a verse a variant form stands for.

   The catalog gives a form in one of two ways: inside the whole verse, where
   its neighbors fix its place, or alone with a word number counted on the
   Uthmani text. The page prints the simple text, which splits a few words the
   Uthmani text joins (yā abati), so numbers are carried across by matching the
   consonants of the two texts. */

const MARKS = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e8\u06ea-\u06ed\u08d3-\u08ff]/g;

/** Consonants only: no vowels, no hamza carriers, no alif. */
export const skeleton = (text) => text.replace(MARKS, '')
  .replace(/[\u0621-\u0623\u0625\u0627\u0671ء]/g, '').replace(/[ىئیے]/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ت')
  .replace(/[^\u0620-\u064a]/g, '');

/** The words of a verse; stand-alone pause and section marks are not words. */
export const words = (text) => text.split(/\s+/).filter((word) => word.replace(MARKS, '').trim() && !/^[۞۩]+$/.test(word));

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

/** 0 for the same consonants, 1 for none shared. */
export function difference(a, b) {
  const [x, y] = [skeleton(a), skeleton(b)];
  return distance(x, y) / Math.max(x.length, y.length, 1);
}

/**
 * For each Uthmani word, the first and last simple word (1-based) that it covers.
 * @returns {[number, number][]}
 */
export function mapWords(uthmani, simple) {
  const map = [];
  let at = 0;
  for (const word of uthmani) {
    const target = skeleton(word);
    let end = at + 1;
    /* A joined vocative or negation: keep taking simple words while they fit better. */
    while (end < simple.length
      && difference(simple.slice(at, end + 1).join(''), target) < difference(simple.slice(at, end).join(''), target)) end += 1;
    map.push([at + 1, Math.min(end, simple.length)]);
    at = end;
  }
  if (at !== simple.length) throw new Error(`Word map ended at ${at} of ${simple.length}: ${simple.join(' ')}`);
  return map;
}

/**
 * The simple words a form stands for, from the verse it is printed in.
 * Null when the text around the form is not this verse.
 * @param {{ before: string, after: string }} context
 */
export function placeInVerse({ before, after }, simple) {
  const head = words(before);
  const tail = words(after);
  if (!head.length && !tail.length) return simple.length <= 2 ? [1, simple.length] : null;
  const same = (a, b) => difference(a, b) <= 0.34;
  const fits = head.every((word, i) => simple[i] && same(word, simple[i]))
    && tail.every((word, i) => same(word, simple[simple.length - tail.length + i] ?? ''));
  const from = head.length + 1;
  const to = simple.length - tail.length;
  return fits && from <= to ? [from, to] : null;
}
