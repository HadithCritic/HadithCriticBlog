/* Ordered (Bayer 8x8) dither between colour stops, the texture of the
 * Rewarding Error plates. Same method as scripts/site/build-project-grounds.mjs,
 * kept here so the blog plates can render grounds of any size and direction. */

export function bayer(size) {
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

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * Raw RGB pixels, one per cell. `along(x, y)` maps the cell's position
 * (0 to 1 on each axis) to a place on the ramp, 0 at the first stop.
 * @param {{ width: number, height: number, stops: string[], along: (x: number, y: number) => number }} options
 * @returns {Buffer}
 */
export function ditherCells({ width, height, stops, along }) {
  const matrix = bayer(8);
  const colors = stops.map(rgb);
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const t = Math.min(1, Math.max(0, along(x / (width - 1), y / (height - 1))));
      const pos = t * (colors.length - 1);
      const i = Math.min(Math.floor(pos), colors.length - 2);
      const threshold = (matrix[y % 8][x % 8] + 0.5) / 64;
      data.set(pos - i > threshold ? colors[i + 1] : colors[i], (y * width + x) * 3);
    }
  }
  return data;
}

/** Spend the first `head` of the distance on only the first 12% of the
 * ramp, so text set there stays on the dark end (still textured, between
 * the first two stops), then run the rest of the ramp. */
export const withHead = (head, along, reach = 0.12) => (x, y) => {
  const t = along(x, y);
  return t < head ? (t / head) * reach : reach + ((t - head) / (1 - head)) * (1 - reach);
};
