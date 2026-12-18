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
 * 8x8 matrix). Rerun after changing a palette:
 *   node scripts/site/build-project-grounds.mjs
 * Writes public/images/projects/ground-<id>-<shape>.png. */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(root, 'public/images/projects');

export const PALETTES = {
  hadith: ['#17182A', '#2C2A45', '#5B4A5E', '#B8875A', '#EDCB8E'],
  tafsir: ['#0F1C17', '#1F3B30', '#4E7360', '#9DB89A', '#DCE6CF'],
  history: ['#121A26', '#28384F', '#5D7894', '#B8AFB0', '#EED7C2'],
  icma: ['#1E1716', '#5A2A20', '#B4462A', '#E28058', '#E8B9A0'],
};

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
};

function bayer(size) {
  let m = [[0]];
  while (m.length < size) {
    const n = m.length;
    const next = Array.from({ length: n * 2 }, () => new Array(n * 2));
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        const v = 4 * m[r][c];
        next[r][c] = v;
        next[r][c + n] = v + 2;
        next[r + n][c] = v + 3;
        next[r + n][c + n] = v + 1;
      }
    }
    m = next;
  }
  return m;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

async function ground(id, stops, shapeName) {
  const { width, height, along } = SHAPES[shapeName];
  const matrix = bayer(8);
  const colors = stops.map(rgb);
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const t = Math.min(1, Math.max(0, along(x / (width - 1), y / (height - 1))));
      const pos = t * (colors.length - 1);
      const i = Math.min(Math.floor(pos), colors.length - 2);
      const threshold = (matrix[y % 8][x % 8] + 0.5) / 64;
      const color = pos - i > threshold ? colors[i + 1] : colors[i];
      data.set(color, (y * width + x) * 3);
    }
  }
  const file = resolve(out, `ground-${id}-${shapeName}.png`);
  await sharp(data, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 9, palette: true }).toFile(file);
  return file;
}

mkdirSync(out, { recursive: true });
for (const [id, stops] of Object.entries(PALETTES)) {
  for (const shape of Object.keys(SHAPES)) {
    console.log(await ground(id, stops, shape));
  }
}
