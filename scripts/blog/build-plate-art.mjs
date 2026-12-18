/* Builds the art for the blog's evidence plates, after the Rewarding Error
 * workflow: ordered-dither grounds generated in code, SVG drawn over them,
 * rendered in Chromium so the site's own faces (Newsreader, Public Sans)
 * set the type.
 *
 *   node scripts/blog/build-plate-art.mjs
 *
 * Writes to public/images/blog/plates/:
 *   ground-<palette>-<shape>.png   figure grounds for EvidencePlate.astro
 *   <slug>.webp, -960, -320         each cover in scripts/blog/plates/
 * A cover either draws over its own dither ground (export svg) or, given a
 * painting under scripts/blog/plates/sources/, lays the ground over it as a
 * wash and draws on top (export html).
 * Rendering the covers needs Playwright's Chromium (npx playwright install
 * chromium) and network access to Google Fonts. */
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { chromium } from 'playwright';
import { ditherCells, withHead } from './lib/dither.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(root, 'public/images/blog/plates');
const coversDir = resolve(root, 'scripts/blog/plates');

/* Figure palettes, shared with the research projects (build-project-grounds). */
const PALETTES = {
  indigo: ['#17182A', '#2C2A45', '#5B4A5E', '#B8875A', '#EDCB8E'],
  sage: ['#0F1C17', '#1F3B30', '#4E7360', '#9DB89A', '#DCE6CF'],
  persimmon: ['#1E1716', '#5A2A20', '#B4462A', '#E28058', '#E8B9A0'],
};

/* Wide: two cards side by side, the head across the top third. Tall: cards
   stacked on a phone, the head in the top tenth. Drawn 4 to 6 CSS pixels a
   cell by background-size: cover. */
const SHAPES = {
  wide: { width: 180, height: 120, along: withHead(0.26, (x, y) => 0.18 * x + 0.82 * y) },
  tall: { width: 80, height: 200, along: withHead(0.1, (x, y) => 0.1 * x + 0.9 * y) },
};

async function writeGround(name, stops, shapeName) {
  const { width, height, along } = SHAPES[shapeName];
  const data = ditherCells({ width, height, stops, along });
  const file = resolve(out, `ground-${name}-${shapeName}.png`);
  await sharp(data, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 9, palette: true }).toFile(file);
  return file;
}

const FONTS = 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700&family=Public+Sans:wght@400..700&display=block';

/* The site's own fallback for ʿayn and hamza, which neither web face has. */
const SERIF = `data:font/woff2;base64,${readFileSync(resolve(root, 'public/fonts/source-serif-4-roman.woff2')).toString('base64')}`;

async function renderCover(page, cover) {
  const { width, height } = cover.cells;
  const cells = ditherCells({ width, height, stops: cover.stops, along: cover.along });
  const png = await sharp(cells, { raw: { width, height, channels: 3 } }).png().toBuffer();
  const ground = `data:image/png;base64,${png.toString('base64')}`;
  const body = cover.painting
    ? cover.html({
      paintingHref: `data:image/webp;base64,${readFileSync(resolve(coversDir, cover.painting)).toString('base64')}`,
      washHref: ground
    })
    : cover.svg(ground);
  await page.setViewportSize({ width: cover.width, height: cover.height });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8">
    <link rel="stylesheet" href="${FONTS}">
    <style>@font-face{font-family:"Source Serif 4";src:url(${SERIF}) format("woff2");font-weight:200 900}
    html,body{margin:0;background:#141528}svg{display:block}</style>
    </head><body>${body}</body></html>`, { waitUntil: 'networkidle' });
  /* A face the cover never uses is not fetched, so ask for both outright. */
  await page.evaluate(() => Promise.all(['500 40px "Newsreader"', '500 40px "Public Sans"'].map((f) => document.fonts.load(f))));
  await page.evaluate(() => document.fonts.ready);
  const faces = await page.evaluate(() => ['Newsreader', 'Public Sans'].map((f) => document.fonts.check(`500 40px "${f}"`)));
  if (faces.includes(false)) throw new Error(`Cover ${cover.slug}: web fonts did not load (Newsreader, Public Sans: ${faces}).`);
  const shot = await page.screenshot({ type: 'png' });
  const files = [];
  for (const [suffix, size, quality] of [['', cover.width, 86], ['-960', 960, 84], ['-320', 320, 82]]) {
    const file = resolve(out, `${cover.slug}${suffix}.webp`);
    await sharp(shot).resize({ width: size }).webp({ quality, effort: 6 }).toFile(file);
    files.push(file);
  }
  return files;
}

mkdirSync(out, { recursive: true });
for (const [name, stops] of Object.entries(PALETTES)) {
  for (const shape of Object.keys(SHAPES)) console.log(await writeGround(name, stops, shape));
}

const covers = readdirSync(coversDir).filter((f) => f.endsWith('.mjs'));
if (covers.length) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    for (const file of covers) {
      const cover = await import(pathToFileURL(resolve(coversDir, file)).href);
      for (const written of await renderCover(page, cover)) console.log(written);
    }
  } finally {
    await browser.close();
  }
}
