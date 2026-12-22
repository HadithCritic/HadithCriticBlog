/* The ordered-dither grounds behind the project cards on /projects/ and
 * the heroes and bands of each project's own page.
 *
 * Each project has a five-stop palette, dark to light. The gradient is
 * dithered with an 8x8 Bayer matrix, one pixel per cell, and the page scales
 * the image up with nearest-neighbor sampling, so every cell stays a crisp
 * square. Two shapes per project: "wide" runs dark to light left to right
 * (desktop banners), "tall" runs top to bottom (phones).
 *
 * The technique follows the Rewarding Error visual brief (Persimmon Haze,
 * 8x8 matrix). Palettes and matrix are in lib/dither.mjs.
 * Rerun after changing a palette:
 *   node scripts/site/build-project-grounds.mjs
 * Writes public/images/projects/ground-<id>-<shape>.png. */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTES, writeDither } from './lib/dither.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(root, 'public/images/projects');

/* Cells across and down. The page draws each cell 5 CSS pixels square, so a
   wide ground covers 1400 x 400 and a tall one 450 x 600: the card banners
   on /projects/. The hero shapes open each project's own page: "hero"
   covers 1500 x 1000, so the light end reaches the right of a laptop
   screen (past it the lightest color carries on), and "hero-tall"
   600 x 1400 (phones). */
const SHAPES = {
  wide: { width: 280, height: 80, along: (x, y) => 0.78 * x + 0.22 * y },
  tall: { width: 90, height: 120, along: (x, y) => 0.2 * x + 0.8 * y },
  hero: { width: 300, height: 200, along: (x, y) => 0.8 * x + 0.2 * y },
  /* On a phone the hero's copy runs down its top half, so the ground stays
     dark there and lightens only toward the evidence card at its foot. */
  'hero-tall': { width: 120, height: 280, along: (x, y) => (0.1 * x + 0.9 * y - 0.35) / 0.55 },
  /* The site footer's project tiles, drawn 3px a cell. Light under the whole
     Arabic name, which stands in the right half. */
  tile: { width: 100, height: 32, along: (x, y) => 1.2 * x + 0.14 * y - 0.12 },
};

function ground(id, stops, shapeName) {
  const { width, height, along } = SHAPES[shapeName];
  return writeDither({
    file: resolve(out, `ground-${id}-${shapeName}.png`),
    width,
    height,
    stops,
    toneAt: (x, y) => along(x / (width - 1), y / (height - 1)),
  });
}

/* Resources and YouTube are not projects: each has a page to open but no card
   on /projects/ and no tile in the footer. */
const HERO_ONLY = new Set(['resources', 'youtube']);

mkdirSync(out, { recursive: true });
for (const [id, stops] of Object.entries(PALETTES)) {
  for (const shape of Object.keys(SHAPES)) {
    if (HERO_ONLY.has(id) && !shape.startsWith('hero')) continue;
    console.log(await ground(id, stops, shape));
  }
}
