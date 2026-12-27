/* The covers of the commentaries read as books (/projects/tafsir/<work>/),
 * drawn from their paintings in the tafsir project's palette.
 *
 * Rerun after changing a painting or adding a commentary:
 *   node scripts/site/build-tafsir-covers.mjs
 * Writes public/images/tafsir/covers/<work>-<shape>.png. */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHAPES, writeCover } from './lib/cover.mjs';
import { PALETTES } from './lib/dither.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dir = resolve(root, 'public/images/tafsir/covers');

const COVERS = [
  { name: 'mujahid', painting: 'mujahid-commentary-scene.webp', focus: { wide: 0.72, tall: 0.72 } },
  { name: 'thawri', painting: 'sufyan-al-thawri-commentary-scene.webp', focus: { wide: 0.76, tall: 0.72 } },
  { name: 'zamakhshari', painting: 'zamakhshari-kashshaf-study-scene.webp', focus: { wide: 0.72, tall: 0.62 } },
];

mkdirSync(dir, { recursive: true });
for (const { name, painting, focus } of COVERS) {
  for (const shape of Object.keys(SHAPES)) {
    const file = resolve(root, 'public/images/tafsir', painting);
    console.log(await writeCover({ dir, name, painting: file, shape, stops: PALETTES.tafsir, focus: focus[shape] }));
  }
}
