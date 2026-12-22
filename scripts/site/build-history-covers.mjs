/* The covers of the history books, drawn from their paintings in the history
 * project's palette (lib/cover.mjs says how).
 *
 * Rerun after changing a painting or adding a book:
 *   node scripts/site/build-history-covers.mjs
 * Writes public/images/history/covers/<slug>-<shape>.png. */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { historySources } from '../../src/data/history/history.ts';
import { SHAPES, writeCover } from './lib/cover.mjs';
import { PALETTES } from './lib/dither.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dir = resolve(root, 'public/images/history/covers');

/** Which side of the painting to keep when it is cropped, 0 left to 1 right. */
const FOCUS = {
  'book-of-apostasy': 0.2,
  khalifa: 0,
  'genealogies-of-quraysh': 0.35,
  'well-informed': 0.7,
  'conquests-of-egypt-and-the-maghrib': 1,
  'book-of-knowledge': 1,
  'knowledge-and-history': 0.6,
  'futuh-al-buldan': 0,
};

mkdirSync(dir, { recursive: true });
for (const source of historySources) {
  if (!source.reader) continue;
  const { slug } = source.reader;
  const painting = resolve(root, `public${source.imageBase}-1600.webp`);
  for (const shape of Object.keys(SHAPES)) {
    console.log(await writeCover({ dir, name: slug, painting, shape, stops: PALETTES.history, focus: FOCUS[slug] }));
  }
}
