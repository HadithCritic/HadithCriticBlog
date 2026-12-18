/**
 * Renders the Blog 89 cover SVG (scripts/blog/plates/sources/<name>.svg) to a
 * PNG of the same size (1920x1080) beside it.
 *
 *   node scripts/blog/plates/render-89-isnad-lift.mjs [name]
 *
 * `name` defaults to 89-isnad-lift. The site uses webp copies of the PNG at
 * 1920, 960 and 320 px wide: public/images/blog/plates/89-isnad-lift*.webp.
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const name = process.argv[2] ?? '89-isnad-lift';
const svg = readFileSync(path.join(here, 'sources', `${name}.svg`), 'utf8');
const width = Number(svg.match(/<svg[^>]*\bwidth="(\d+)"/)[1]);
const height = Number(svg.match(/<svg[^>]*\bheight="(\d+)"/)[1]);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height } });
await page.setContent(`<!doctype html><style>html,body{margin:0;background:#000}svg{display:block}</style>${svg}`, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(here, 'sources', `${name}.png`), clip: { x: 0, y: 0, width, height } });
await browser.close();
console.log(`wrote sources/${name}.png (${width}x${height})`);
