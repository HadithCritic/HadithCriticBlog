/* The verses of the Tanzil simple text, by "surah:verse". */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const letters = (text) => text.replace(/[\u064b-\u0652\u0670]/g, '');

/**
 * The file prints the basmala at the head of the first verse of a surah, twice
 * with an extra shadda (95 and 97). It is taken off: it counts as a verse in 1 only.
 */
export function readSimpleText(catalogDir) {
  const lines = readFileSync(join(catalogDir, 'Catalog Data/tanzil-simple-1.1.txt'), 'utf8').split(/\r?\n/);
  const verses = new Map(lines.filter((line) => /^\d+\|\d+\|/.test(line)).map((line) => {
    const [surah, verse, text] = line.split('|');
    return [`${surah}:${verse}`, text.trim()];
  }));
  const basmala = letters(verses.get('1:1'));
  for (const [ref, text] of verses) {
    if (!ref.endsWith(':1') || ref === '1:1') continue;
    const words = text.split(' ');
    if (letters(words.slice(0, 4).join(' ')) === basmala) verses.set(ref, words.slice(4).join(' '));
  }
  return verses;
}
