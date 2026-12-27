/* al-Ṭabarī on al-Fātiḥa in English was edited by hand as seven HTML pages
   (src/data/tafsir/pages/tabari/001/). This reads them into the segments the
   reader shows, so no page of the site injects that HTML:

     src/data/tafsir/tabari/fatiha.json   verses > chapters > segments, and the notes

   Segments and runs are those of ./lib/tabari-arabic.mjs, with two additions:
   a run ['q', runs] may hold runs, and a report has `by`, its narrator.
   Run it again after editing a page. It stops if a word of a chapter is lost.

   Usage: node scripts/tafsir/build-tafsir-fatiha.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { parseFragment } from 'parse5';

const root = path.resolve(import.meta.dirname, '..', '..');
const VERSES = 7;

const attr = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
const has = (node, name) => (attr(node, 'class') ?? '').split(/\s+/).includes(name);
const kids = (node) => node.childNodes ?? [];
function find(node, test) {
  for (const child of kids(node)) {
    if (child.tagName && test(child)) return child;
    const inside = find(child, test);
    if (inside) return inside;
  }
  return null;
}
const all = (node, test) => kids(node).flatMap((child) => [...(child.tagName && test(child) ? [child] : []), ...all(child, test)]);
const text = (node) => (node.nodeName === '#text' ? node.value : kids(node).map(text).join(''));
const squeeze = (value) => value.replace(/\s+/g, ' ');

/* Marks of the page and not of the text: portraits, numbers, and the second copy of a report. */
const PAGE_ONLY = ['portrait-slot', 'report__emblem', 'report__eyebrow', 'report__subtitle', 'source-transcription', 'report__transmission-label', 'isnad-label', 'report__context-label', 'report__preface-label', 'report-intro'];
const pageOnly = (node) => node.tagName === 'svg' || PAGE_ONLY.some((name) => has(node, name));

const pageLabel = (node) => node.tagName === 'figcaption' && text(node).trim() === 'Poetic evidence';

function runs(node) {
  const out = [];
  for (const child of kids(node)) {
    if (child.nodeName === '#text') out.push(squeeze(child.value));
    else if (!child.tagName || pageOnly(child)) continue;
    else if (has(child, 'tfr-noteref')) out.push(['n', Number(attr(child, 'data-note-link'))]);
    else if (has(child, 'scripture-quote') || has(child, 'lemma-inline')) out.push(['q', runs(child)]);
    else if (has(child, 'qref')) {
      const [, surah, verse] = /(\d+):(\d+)/.exec(text(child));
      out.push(['r', squeeze(text(child)).trim(), Number(surah), Number(verse), Number(verse)]);
    } else if (child.tagName === 'em' || child.tagName === 'cite' || child.tagName === 'i') out.push(['i', squeeze(text(child))]);
    else out.push(...runs(child));
  }
  const joined = out.reduce((found, run) => (typeof run === 'string' && typeof found.at(-1) === 'string' ? [...found.slice(0, -1), squeeze(found.at(-1) + run)] : [...found, run]), []);
  return joined
    .map((run, i) => (typeof run !== 'string' ? run : (i ? run : run.trimStart())))
    .map((run, i, list) => (typeof run !== 'string' ? run : list[i + 1]?.[0] === 'n' || i === list.length - 1 ? run.trimEnd() : run))
    .filter((run) => run !== '');
}

function report(node) {
  const chain = all(node, (item) => (has(item, 'isnad-text') || has(item, 'report__transmission-text')) && !within(node, item, 'source-transcription'));
  const context = find(node, (item) => has(item, 'report__context'));
  const preface = find(node, (item) => has(item, 'report__preface'));
  const words = all(node, (item) => has(item, 'report__text'));
  const parallel = find(node, (item) => has(item, 'report__parallel'));
  const join = (parts) => parts.flatMap((part, i) => [...(i ? [' '] : []), ...part]);
  return {
    by: squeeze(text(find(node, (item) => item.tagName === 'h3'))).trim(),
    i: join(chain.map(runs)),
    m: join([...(context ? [[...runs(context), ':']] : []), ...(preface ? [runs(preface)] : []), ...words.map(runs), ...(parallel ? [runs(parallel)] : [])]),
  };
}
function within(top, node, name) {
  for (let at = node.parentNode; at && at !== top; at = at.parentNode) if (has(at, name)) return true;
  return false;
}

function poem(node) {
  const caption = find(node, (item) => has(item, 'tfr-poem__attribution'));
  const before = kids(node).filter((item) => item.tagName === 'div').flatMap(runs);
  const quotes = all(node, (item) => item.tagName === 'blockquote' && !all(item, (inner) => inner.tagName === 'blockquote').length);
  const lines = quotes.flatMap((quote) => {
    const spans = kids(quote).filter((item) => item.tagName === 'span');
    return spans.length ? spans.map(runs) : [runs(quote)];
  });
  const lead = caption ? runs(caption) : before;
  const figure = find(node, (item) => item.tagName === 'figcaption');
  /* A caption that names the poet is kept; the label "Poetic evidence" is the page's. */
  const by = figure && !caption && !pageLabel(figure) ? squeeze(text(figure)).trim() : undefined;
  return [...(lead.length ? [{ t: 'c', x: lead }] : []), { t: 'p', ...(by ? { by } : {}), l: lines.map((line) => [line]) }];
}

function segments(node, label) {
  const out = [];
  let speaker = label;
  for (const child of kids(node)) {
    if (!child.tagName) {
      if (child.nodeName === '#text' && child.value.trim()) throw new Error(`Text outside a paragraph: ${child.value.trim().slice(0, 60)}`);
      continue;
    }
    if (has(child, 'speaker-label') || has(child, 'source-prose__label') || has(child, 'exchange__label')) { speaker = squeeze(text(child)).trim(); continue; }
    if (child.tagName === 'p') { out.push({ t: 'c', x: runs(child), ...(speaker ? { v: speaker } : {}) }); speaker = undefined; continue; }
    if (has(child, 'report')) {
      const last = out.at(-1);
      if (last?.t === 'g') last.r.push(report(child));
      else out.push({ t: 'g', r: [report(child)] });
    } else if (child.tagName === 'figure') out.push(...poem(child));
    else if (has(child, 'report__transmission-wording')) out.push({ t: 'c', x: runs(child) });
    else if (has(child, 'prose') && !all(child, (item) => item.tagName === 'p').length) out.push({ t: 'c', x: runs(child), ...(speaker ? { v: speaker } : {}) });
    else { out.push(...segments(child, speaker)); speaker = undefined; }
  }
  return out;
}

const letters = (value) => [...value.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '')].sort().join('');
const shown = (value) => (typeof value === 'string' ? value
  : Array.isArray(value) ? (value[0] === 'n' && typeof value[1] === 'number' ? '' : ['q', 'i', 'r'].includes(value[0]) && value.length > 1 ? shown(value[1]) : value.map(shown).join(''))
  : Object.entries(value).filter(([key]) => key !== 't').map(([, item]) => shown(item)).join(''));
const kept = (node) => (node.nodeName === '#text' ? node.value : pageOnly(node) || pageLabel(node) || has(node, 'tfr-noteref') ? '' : kids(node).map(kept).join(''));

const verses = [];
for (let verse = 1; verse <= VERSES; verse++) {
  const page = parseFragment(fs.readFileSync(path.join(root, 'src/data/tafsir/pages/tabari/001', `${String(verse).padStart(3, '0')}.html`), 'utf8'));
  const chapters = all(page, (node) => has(node, 'chapter')).map((chapter) => {
    const content = find(chapter, (node) => has(node, 'chapter__content'));
    const g = segments(content);
    if (letters(kept(content)) !== letters(shown(g))) throw new Error(`Verse ${verse}: words of the chapter "${text(find(chapter, (node) => node.tagName === 'h2'))}" are lost.`);
    return { title: squeeze(text(find(chapter, (node) => node.tagName === 'h2'))).trim(), g };
  });
  const notes = all(page, (node) => has(node, 'tfr-note')).map((note) => ({
    id: Number(attr(note, 'id').replace('note-', '')),
    x: runs(find(note, (node) => has(node, 'tfr-note__en'))),
    at: squeeze(text(find(note, (node) => has(node, 'tfr-note__ref')))).trim(),
  }));
  verses.push({ n: verse, chapters, notes });
}
fs.writeFileSync(path.join(root, 'src/data/tafsir/tabari/fatiha.json'), `${JSON.stringify({ verses }, null, 1)}\n`);
console.log(verses.map((v) => `1:${v.n} ${v.chapters.length} chapters, ${v.notes.length} notes`).join('\n'));
