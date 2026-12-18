/**
 * Builds the artwork for a study's announcement email (sent with Resend):
 * textured gradients drawn from the Rewarding Error texture library, and an
 * email-safe JPEG of the study's plate. Email clients cannot be trusted with
 * CSS gradients, filters or WebP, so every surface is a JPEG served from
 * /images/email/<slug>/, with a solid color behind it in the HTML.
 *
 *   node scripts/blog/build-email-art.mjs 89-common-link
 *
 * Textures:
 *   masthead  "Tottori Dunes": navy to golden sand under a mezzotint grain.
 *   quote     "Lantern Dusk": indigo to candlelight under a braille-dot field.
 */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/* Each email lists its plate; the textures are shared. */
const STUDIES = {
  '89-common-link': { plate: 'public/images/blog/plates/89-isnad-lift.webp' },
};

const slug = process.argv[2];
const study = STUDIES[slug];
if (!study) throw new Error(`Usage: node scripts/blog/build-email-art.mjs <${Object.keys(STUDIES).join('|')}>`);
const out = resolve(root, 'public/images/email', slug);
mkdirSync(out, { recursive: true });

const hex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));

/** The color at t (0 to 1) along stops of [position, '#rrggbb']. */
function ramp(stops, t) {
  const at = Math.min(1, Math.max(0, t));
  for (let i = 1; i < stops.length; i++) {
    const [p1, c1] = stops[i];
    if (at <= p1) {
      const [p0, c0] = stops[i - 1];
      const k = (at - p0) / (p1 - p0 || 1);
      const [a, b] = [hex(c0), hex(c1)];
      return a.map((v, j) => v + (b[j] - v) * k);
    }
  }
  return hex(stops[stops.length - 1][1]);
}

/* A repeatable hash, so the textures come out the same on every build. */
function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

async function write(name, width, height, paint) {
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = paint(x, y);
      const i = (y * width + x) * 3;
      data[i] = clamp(r);
      data[i + 1] = clamp(g);
      data[i + 2] = clamp(b);
    }
  }
  const file = resolve(out, name);
  const info = await sharp(data, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 82, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(file);
  console.log(`${name}: ${width}x${height}, ${Math.round(info.size / 1024)} KB`);
}

/* Tottori Dunes, drawn at twice the 600 px email width. The navy holds the
   headline; the sand rises behind the study card. */
const DUNES = [
  [0, '#141c30'],
  [0.42, '#1a2b4a'],
  [0.62, '#476285'],
  [0.77, '#b2b4af'],
  [0.88, '#cca371'],
  [1, '#a9733f'],
];

/* Mezzotint: irregular light flecks from two scales of cell noise, denser
   where the ground is lighter, as in the reference. */
function mezzotint(x, y, base, t) {
  const coarse = hash(x >> 3, y >> 3, 11);
  const fine = hash(x >> 1, y >> 1, 23);
  const grain = coarse * 0.62 + fine * 0.38;
  const threshold = 0.74 - t * 0.12;
  if (grain > threshold) return base.map((v) => v + 22 + (grain - threshold) * 60);
  if (grain < 0.16) return base.map((v) => v - 9);
  return base.map((v) => v + (fine - 0.5) * 6);
}

/* Tall enough to cover the masthead on a phone, where the column narrows
   and the text runs longer; the HTML anchors it to the bottom edge. */
await write('masthead.jpg', 1200, 2600, (x, y) => {
  // A slight diagonal keeps the horizon from reading as a ruled line.
  const t = y / 2600 + (x / 1200 - 0.5) * 0.04;
  return mezzotint(x, y, ramp(DUNES, t), t);
});

/* Lantern Dusk: indigo above, candlelight rising from the lower edge, under
   a braille field of 2x3 cells on a 14 px pitch (7 px at email size). */
const LANTERN = [
  [0, '#28344f'],
  [0.45, '#3d4563'],
  [0.72, '#65637a'],
  [0.9, '#a6928f'],
  [1, '#c1ac9a'],
];

await write('quote.jpg', 1200, 640, (x, y) => {
  const t = y / 640 + Math.abs(x / 1200 - 0.62) * -0.1;
  const base = ramp(LANTERN, t);
  const pitch = 14;
  const cx = Math.floor(x / pitch);
  const cy = Math.floor(y / pitch);
  // Every third column and fourth row is the gap between braille cells.
  if (cx % 3 === 2 || cy % 4 === 3) return base;
  const raised = hash(cx, cy, 41) > 0.42;
  if (!raised) return base;
  const dx = x - (cx * pitch + pitch / 2);
  const dy = y - (cy * pitch + pitch / 2);
  const d = Math.hypot(dx, dy);
  const radius = 3.4;
  if (d > radius) return base;
  const glow = (0.13 + t * 0.36) * Math.min(1, (radius - d) / 1.2);
  return base.map((v) => v + (255 - v) * glow);
});

/* The study's plate, cropped to the card's 3:2 window and saved as JPEG. */
const plate = resolve(out, 'study.jpg');
const plateInfo = await sharp(resolve(root, study.plate))
  .resize(1104, 736, { fit: 'cover', position: 'centre' })
  .jpeg({ quality: 80, mozjpeg: true })
  .toFile(plate);
console.log(`study.jpg: 1104x736, ${Math.round(plateInfo.size / 1024)} KB`);
