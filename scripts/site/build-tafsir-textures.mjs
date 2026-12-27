/* The grounds of the Tafsir library's front page (/projects/tafsir/), of its
 * books' title pages and of the reading pages: the dither behind each hero, and
 * one textured cover for each commentary.
 *
 * The palettes and textures follow a reference set of textured
 * gradients. The hero is drawn like every other project's, with the 8x8 dither
 * of lib/dither.mjs one pixel a cell. The covers are drawn at twice their
 * size on the page: a five-stop gradient, dark at the head where the title
 * stands, with the texture laid over it in a lighter tone of the same color.
 *
 * Rerun after changing a palette or a texture:
 *   node scripts/site/build-tafsir-textures.mjs
 * Writes public/images/tafsir/library/ground-<shape>.png, <work>.webp,
 * ground-<work>-page.png and its -tall and, for the commentaries with a title
 * page, ground-<work>.png and its -tall. */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { writeDither } from './lib/dither.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(root, 'public/images/tafsir/library');

/* Cedar Smoke, with bronze in its middle. The shapes are those of the other
   projects' heroes (build-project-grounds.mjs), but the wide one stays dark
   for longer, under the text on its left. */
const GROUND = ['#1B1815', '#3A2F27', '#735843', '#B79D82', '#E3D7C4'];
const GROUND_SHAPES = {
  hero: { width: 300, height: 200, along: (x, y) => (0.8 * x + 0.2 * y) ** 1.25 },
  'hero-tall': { width: 120, height: 280, along: (x, y) => (0.1 * x + 0.9 * y - 0.35) / 0.55 },
};

/* A title page's hero is in the colors of the book's cover. It is taller than
   the others, for the figure at its foot. */
const BOOK_SHAPES = {
  '': { width: 300, height: 300, along: (x, y) => (0.85 * x + 0.15 * y) ** 1.4 },
  '-tall': { width: 250, height: 450, along: (x, y) => (0.12 * x + y - 0.2) / 0.6 },
};

/* A reading page opens with a low band of the same colors. */
const PAGE_SHAPES = {
  '-page': { width: 300, height: 90, along: (x, y) => (0.95 * x + 0.05 * y) ** 1.3 },
  '-page-tall': { width: 120, height: 90, along: (x, y) => (0.6 * x + 0.4 * y) ** 1.8 },
};

const WIDTH = 600;
const HEIGHT = 800;
const CREAM = [255, 246, 228];

const clamp = (value) => Math.min(1, Math.max(0, value));
const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/* The same picture every run. */
function random(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distance from the center of the pixel's cell, in a grid `pitch` pixels square. */
const inCell = (value, pitch) => (value % pitch) - pitch / 2 + 0.5;

/* Each texture returns how much of it covers a pixel, 0 to 1. */
const TEXTURES = {
  diamonds: () => (x, y) => 1 - smooth(6.6, 8.2, Math.abs(inCell(x, 25)) + Math.abs(inCell(y, 25))),
  rings: () => (x, y) => {
    const r = Math.hypot(inCell(x, 25), inCell(y, 25));
    return smooth(2.6, 3.8, r) * (1 - smooth(6.8, 8, r));
  },
  /* Six-dot cells, two across and three down, a little over half of the dots raised. */
  braille: () => {
    const next = random(538);
    const raised = Array.from({ length: 64 * 64 }, () => next() < 0.56);
    return (x, y) => {
      const [col, row] = [Math.floor(x / 12), Math.floor(y / 12)];
      if (col % 3 === 2 || row % 4 === 3 || !raised[(row % 64) * 64 + (col % 64)]) return 0;
      return 1 - smooth(3.2, 4.4, Math.hypot(inCell(x, 12), inCell(y, 12)));
    };
  },
  /* Mezzotint: noise, softened and cut so that a fifth of it shows. */
  mezzotint: async () => {
    const next = random(104);
    const noise = Buffer.from(Array.from({ length: WIDTH * HEIGHT }, () => Math.floor(next() * 256)));
    const soft = await sharp(noise, { raw: { width: WIDTH, height: HEIGHT, channels: 1 } })
      .blur(2.6).normalise().toColourspace('b-w').raw().toBuffer();
    const level = Uint8Array.from(soft).sort()[Math.floor(soft.length * 0.8)];
    return (x, y) => smooth(level - 4, level + 6, soft[y * WIDTH + x]);
  },
};

/* `hold` is how far down the darkest color lasts, under the title; `ground`
   is the hero of the book's title page, from its text to its far side. The one
   read verse by verse has no title page, and `page` for its reading pages. */
const COVERS = [
  { work: 'mujahid', texture: 'mezzotint', hold: 0.16, stops: ['#1A2B49', '#486285', '#B2B4AF', '#CDA371', '#A8733F'], ground: ['#111C31', '#1A2B49', '#486285', '#B2B4AF', '#CDA371'] }, // Tottori Dunes
  { work: 'thawri', texture: 'rings', hold: 0.16, stops: ['#0F1A30', '#253952', '#61687B', '#B18886', '#D9AB9E'], ground: ['#0F1A30', '#253952', '#61687B', '#B18886', '#D9AB9E'] }, // Harbor Dawn
  { work: 'tabari', texture: 'diamonds', hold: 0.16, stops: ['#24150E', '#5D2E1C', '#A45630', '#D38D5C', '#EAC18D'], page: ['#1C100B', '#3F2016', '#854326', '#CE8A5B', '#EAC18D'] }, // Autumn Ridge
  { work: 'zamakhshari', texture: 'braille', hold: 0.3, stops: ['#28334F', '#656379', '#C1AC99', '#BEA6A4', '#8F939E'], ground: ['#1A2236', '#28334F', '#656379', '#C1AC99', '#BEA6A4'] }, // Lantern Dusk
];

async function cover({ work, texture, hold, stops }) {
  const colors = stops.map(rgb);
  const covered = await TEXTURES[texture]();
  const data = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y += 1) {
    const at = clamp((y / (HEIGHT - 1) - hold) / (1 - hold)) * (stops.length - 1);
    const i = Math.min(Math.floor(at), stops.length - 2);
    const base = mix(colors[i], colors[i + 1], at - i);
    const light = mix(base, CREAM, 0.42);
    const strength = 0.22 + 0.78 * smooth(0.12, 0.6, y / HEIGHT);
    for (let x = 0; x < WIDTH; x += 1) {
      data.set(mix(base, light, covered(x, y) * strength).map(Math.round), (y * WIDTH + x) * 3);
    }
  }
  const file = resolve(out, `${work}.webp`);
  await sharp(data, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } }).webp({ quality: 84 }).toFile(file);
  return file;
}

const ground = (name, stops, { width, height, along }) => writeDither({
  file: resolve(out, `ground-${name}.png`),
  width,
  height,
  stops,
  toneAt: (x, y) => along(x / (width - 1), y / (height - 1)),
});

mkdirSync(out, { recursive: true });
for (const [shape, size] of Object.entries(GROUND_SHAPES)) console.log(await ground(shape, GROUND, size));
for (const item of COVERS) {
  console.log(await cover(item));
  for (const [shape, size] of Object.entries(item.ground ? { ...BOOK_SHAPES, ...PAGE_SHAPES } : PAGE_SHAPES)) {
    console.log(await ground(item.work + shape, item.ground ?? item.page, size));
  }
}
