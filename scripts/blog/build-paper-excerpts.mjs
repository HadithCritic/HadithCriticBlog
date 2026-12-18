/* Typesets the paper excerpts shown by PaperExcerpt.astro.
 *
 *   node scripts/blog/build-paper-excerpts.mjs
 *
 * Each module in scripts/blog/excerpts/ lists passages as segments (see
 * 89-common-link.mjs). Chromium sets every passage justified in the site's
 * own face, Source Serif 4 (self-hosted from public/fonts), set ragged
 * right as the page is, at two
 * measures: wide for the column and narrow for a phone, where a scaled
 * wide sheet would shrink the type. The position of every word is written
 * to src/data/blog/excerpts/<module>.json, and the component draws the sheet
 * as SVG from it, so the text stays text and the page needs no images.
 * Needs Playwright's Chromium. */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const specs = resolve(root, 'scripts/blog/excerpts');
const out = resolve(root, 'src/data/blog/excerpts');

/* The files the page serves, so the metrics match the page. */
const face = (file) => `data:font/woff2;base64,${readFileSync(resolve(root, 'public/fonts', file)).toString('base64')}`;
const SERIF = face('source-serif-4-roman.woff2');
const SERIF_IT = face('source-serif-4-italic.woff2');

/* Sheet geometry in SVG units, which are CSS pixels at the column width. */
export const MEASURES = {
  wide: { width: 680, margin: 64, size: 19, leading: 30, top: 92, bottom: 40 },
  narrow: { width: 340, margin: 24, size: 16.5, leading: 26, top: 80, bottom: 28 },
};

/** Splits segments into words, each with its kind and italic flag. */
function words(segments) {
  const list = [];
  for (const { k, t } of segments) {
    let italic = false;
    for (const raw of t.split(/\s+/).filter(Boolean)) {
      const opens = raw.startsWith('*');
      const closes = raw.endsWith('*') && (raw.length > 1 || !opens);
      if (opens) italic = true;
      list.push({ k, t: raw.replace(/\*/g, ''), i: italic });
      if (closes) italic = false;
    }
  }
  return list;
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function layout(page, list, m) {
  const html = list.map((w, n) => `<span data-n="${n}"${w.i ? ' style="font-style:italic"' : ''}>${escapeHtml(w.t)}</span>`).join(' ');
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8">
    <style>
      @font-face{font-family:"Source Serif 4";src:url(${SERIF}) format("woff2");font-weight:200 900;font-style:normal}
      @font-face{font-family:"Source Serif 4";src:url(${SERIF_IT}) format("woff2");font-weight:200 900;font-style:italic}
      body{margin:0}
      #t{width:${m.width - 2 * m.margin}px;font:400 ${m.size}px/${m.leading}px "Source Serif 4",serif;
        font-optical-sizing:auto;text-align:left;hyphens:none;text-wrap:pretty;font-kerning:normal}
    </style></head><body><div id="t">${html}</div></body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => Promise.all(['400 20px "Source Serif 4"', 'italic 400 20px "Source Serif 4"'].map((f) => document.fonts.load(f))));
  const ok = await page.evaluate(() => document.fonts.check('400 20px "Source Serif 4"') && document.fonts.check('italic 400 20px "Source Serif 4"'));
  if (!ok) throw new Error('Source Serif 4 did not load from public/fonts.');
  const boxes = await page.evaluate(() => {
    const origin = document.getElementById('t').getBoundingClientRect();
    return [...document.querySelectorAll('#t span')].map((s) => {
      const r = s.getBoundingClientRect();
      return { x: r.left - origin.left, y: r.top - origin.top, w: r.width };
    });
  });
  /* Group into lines by their top edge. */
  const lines = [];
  boxes.forEach((b, n) => {
    const index = Math.round(b.y / m.leading);
    (lines[index] ??= []).push({ ...list[n], x: +(b.x + m.margin).toFixed(2), w: +b.w.toFixed(2) });
  });
  return lines.filter(Boolean).map((ws) => ws.map(({ k, t, i, x, w }) => (i ? { k, t, i: 1, x, w } : { k, t, x, w })));
}

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const file of readdirSync(specs).filter((f) => f.endsWith('.mjs'))) {
    const { excerpts } = await import(pathToFileURL(resolve(specs, file)).href);
    const result = {};
    for (const [id, spec] of Object.entries(excerpts)) {
      const list = words(spec.segments);
      const layouts = {};
      for (const [name, m] of Object.entries(MEASURES)) layouts[name] = { ...m, lines: await layout(page, list, m) };
      result[id] = {
        work: spec.work,
        href: spec.href,
        page: spec.page,
        head: spec.head,
        /* The quoted passage alone, for readers that skip the drawing. */
        quote: spec.segments.filter((s) => s.k !== 'ctx').map((s) => s.t.replace(/\*/g, '')).join(' '),
        context: spec.segments.some((s) => s.k === 'ctx'),
        highlight: spec.segments.some((s) => s.k === 'hl'),
        /* True when the source prints note calls inside the quoted text. */
        notesOmitted: spec.notesOmitted === true,
        layouts,
      };
    }
    const target = resolve(out, `${basename(file, '.mjs')}.json`);
    writeFileSync(target, `${JSON.stringify(result)}\n`);
    console.log(target);
  }
} finally {
  await browser.close();
}
