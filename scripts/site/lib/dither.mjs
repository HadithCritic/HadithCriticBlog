/* The ordered dither shared by the project grounds and the history covers:
 * a five-stop palette per project, dark to light, and an 8x8 Bayer matrix.
 * One pixel is one cell; the page scales it up with nearest-neighbor
 * sampling, so every cell stays a crisp square. */
import sharp from 'sharp';

export const PALETTES = {
  hadith: ['#17182A', '#2C2A45', '#5B4A5E', '#B8875A', '#EDCB8E'],
  tafsir: ['#0F1C17', '#1F3B30', '#4E7360', '#9DB89A', '#DCE6CF'],
  history: ['#121A26', '#28384F', '#5D7894', '#B8AFB0', '#EED7C2'],
  icma: ['#1E1716', '#5A2A20', '#B4462A', '#E28058', '#E8B9A0'],
  qiraat: ['#1B1420', '#3A2742', '#75557E', '#B79BB5', '#E6D6DF'],
  resources: ['#0C1A1F', '#13363F', '#226470', '#93BFAF', '#EBDFB8'],
  youtube: ['#1C0C11', '#46141F', '#A8424F', '#D79A92', '#F0D2C6'],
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

const MATRIX = bayer(8);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The palette color at a tone from 0 to 1, stepped to the next stop where the matrix says so. */
function cellColor(colors, tone, threshold) {
  const pos = Math.min(1, Math.max(0, tone)) * (colors.length - 1);
  const i = Math.min(Math.floor(pos), colors.length - 2);
  return pos - i > threshold ? colors[i + 1] : colors[i];
}

/** Draws `width` x `height` cells; `toneAt(x, y)` says how light each is, 0 to 1. */
export async function writeDither({ file, width, height, stops, toneAt }) {
  const colors = stops.map(rgb);
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const threshold = (MATRIX[y % 8][x % 8] + 0.5) / 64;
      data.set(cellColor(colors, toneAt(x, y), threshold), (y * width + x) * 3);
    }
  }
  await sharp(data, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 9, palette: true }).toFile(file);
  return file;
}

/** The same cells laid over a picture: `coverAt(x, y)` says how much of it they hide, 0 to 1. */
export async function writeDissolve({ file, width, height, stops, toneAt, coverAt }) {
  const colors = stops.map(rgb);
  const data = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const threshold = (MATRIX[y % 8][x % 8] + 0.5) / 64;
      if (coverAt(x, y) > threshold) data.set([...cellColor(colors, toneAt(x, y), threshold), 255], (y * width + x) * 4);
    }
  }
  await sharp(data, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 9, palette: true }).toFile(file);
  return file;
}
