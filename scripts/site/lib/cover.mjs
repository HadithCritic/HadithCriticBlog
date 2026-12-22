/* The cover of a book's page: its painting redrawn as an ordered dither in
 * the project's palette, so every book opens on its own ground.
 *
 * "wide" is 1920 x 780 CSS pixels, dark at the left where the copy sits, with
 * the painting coming up toward the right; the page aligns it to the right.
 * "tall" is 1000 x 480, the painting fading down into the dark, for screens
 * where the copy runs under it. Cells are 3 CSS pixels square, fine enough
 * for the figures in the paintings to read. */
import { resolve } from 'node:path';
import sharp from 'sharp';
import { writeDither } from './dither.mjs';

const CELL = 3;

export const SHAPES = {
  wide: { width: 1920 / CELL, height: 780 / CELL, from: Math.round(800 / CELL) },
  tall: { width: Math.round(1000 / CELL), height: 480 / CELL, from: 0 },
};

const smooth = (value) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** The painting's lightness at every cell of a `width` x `height` frame. */
async function lightness(file, width, height, focus) {
  const image = sharp(file);
  const meta = await image.metadata();
  const scale = Math.max(width / meta.width, height / meta.height);
  const scaled = { width: Math.ceil(meta.width * scale), height: Math.ceil(meta.height * scale) };
  const data = await image
    .resize(scaled.width, scaled.height, { fit: 'fill' })
    .extract({ left: Math.round((scaled.width - width) * focus), top: Math.round((scaled.height - height) * 0.35), width, height })
    .greyscale()
    .normalise({ lower: 2, upper: 98 })
    .toColourspace('b-w')
    .raw()
    .toBuffer();
  return (x, y) => data[y * width + x] / 255;
}

/** Writes `<dir>/<name>-<shape>.png`; `focus` is the side of the painting to keep, 0 left to 1 right. */
export async function writeCover({ dir, name, painting, shape, stops, focus = 0.5 }) {
  const { width, height, from } = SHAPES[shape];
  const span = width - from;
  const light = await lightness(painting, span, height, focus);
  const tone = (value) => 0.05 + 0.95 * value;
  return writeDither({
    file: resolve(dir, `${name}-${shape}.png`),
    width,
    height,
    stops,
    toneAt: (x, y) => {
      if (shape === 'tall') {
        const fade = 1 - smooth((y / height - 0.42) / 0.58);
        return tone(light(x, y)) * fade;
      }
      if (x < from) return 0.12 * smooth(x / from);
      const rise = smooth((x - from) / (span * 0.42));
      return 0.12 * (1 - rise) + tone(light(x - from, y)) * rise;
    },
  });
}
