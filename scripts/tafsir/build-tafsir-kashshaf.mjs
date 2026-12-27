/* al-Zamakhsharī's al-Kashshāf for the site, from the reviewed bilingual
   master. The master keeps his passages in the order of the book; this only
   sorts what the page needs: the verses a passage opens with apart from what
   he says on them, his text run on across the printed pages and divided where
   his argument turns, the Arabic beside the English, and the notes printed
   under his text with the passage they belong to. No wording is changed.

     node scripts/tafsir/build-tafsir-kashshaf.mjs [master.json]

   Writes src/data/tafsir/zamakhshari/{index,preface}.json and surahs/NNN.json. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { joinArabic, joinEnglish, paragraphsAt, paragraphsOf } from './lib/kashshaf-paragraphs.mjs';

const DEFAULT = join(homedir(), 'Desktop', 'Tafsir', 'Tafsir Kashshaf', 'Resolved Kashshaf', 'Al-Kashshaf - Resolved Bilingual Master.json');
const master = JSON.parse(readFileSync(resolve(process.argv[2] ?? DEFAULT), 'utf8'));
const out = resolve('src/data/tafsir/zamakhshari');
/* A long surah is divided between passages into pages of about this many English words. */
const PAGE_WORDS = 9000;

const words = (text) => text.split(/\s+/).filter(Boolean).length;
/* An empty line in the English opens a paragraph; any other break is a space. */
const clean = (text) => text.replace(/\u200c/g, '').split(/\n\s*\n/).map((piece) => piece.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n\n');
const fail = (message) => { throw new Error(`al-Kashshaf: ${message}`); };
const pageOf = (source) => Number(source.page);
const volumeOf = (source) => Number(source.volume);

/* ── The verses at the head of a passage ─────────────────────────── */

/** Where the last of a run of printed verse numbers ends: "… (16) … (17)". */
function afterNumbers(text, from, to) {
  let at = 0;
  for (let verse = from; verse <= to; verse += 1) {
    const mark = new RegExp(`\\(\\s*${verse}\\s*\\)`, 'g');
    mark.lastIndex = at;
    if (!mark.exec(text)) return 0;
    at = mark.lastIndex;
  }
  return at;
}

/** Every place a quotation the text opens with could close. */
function quotationEnds(text) {
  const pair = { '“': '”', '‘': '’', '"': '"', "'": "'", '{': '}' }[text[0]];
  if (!pair) return [];
  return [...text.matchAll(new RegExp(`[${pair}](?!\\p{L})`, 'gu'))].map((match) => match.index + 1).filter((at) => at > 1);
}

const HEADING = /^\s*\[[^\]]*\]\s*/;
const CLOSING = /^(?:[\s.?!؟”"»})]|[’'](?!\p{L})|\(\d+[–-]\d+\))*/u;
/* The closing marks and stops that belong with the verses and not with the comment. */
const withClosing = (text, at) => at + CLOSING.exec(text.slice(at))[0].length;

const letters = (text) => (text.match(/\p{L}/gu) ?? []).length;
/* How many letters English has for one of the Arabic's, at the least and the most. */
const [LEAST, MOST] = [1.1, 3.2];

/** Parts the verses at the head of a passage from the comment; leaves it whole where the English does not show the place. */
function splitVerses(ar, en, from, to) {
  const body = en.replace(HEADING, '');
  const arEnd = afterNumbers(ar, from, to);
  if (!arEnd) return { ar, en: body };
  const size = letters(ar.slice(0, arEnd));
  const fits = (at) => {
    const share = letters(body.slice(0, at)) / size;
    return at > 0 && share >= LEAST && share <= Math.max(MOST, 40 / size);
  };
  /* In a few surahs the English puts each number before its verse, and an empty line after the last. */
  const before = new RegExp(`^\\(${from}\\)`).test(body);
  const last = before ? body.indexOf(`(${to})`) : 0;
  const line = last < 0 ? -1 : last + body.slice(last).search(/\n\s*\n/);
  const enEnd = [before ? 0 : afterNumbers(body, from, to), ...quotationEnds(body), line].find(fits);
  if (!enEnd) return { ar, en: body };
  const [a, e] = [withClosing(ar, arEnd), withClosing(body, enEnd)];
  return { verses: { ar: clean(ar.slice(0, a)), en: clean(body.slice(0, e)) }, ar: ar.slice(a), en: body.slice(e) };
}

/* ── The text of a passage ───────────────────────────────────────── */

const segmentOf = (part) => part.segment_id.split('.review')[0];

/* A note is numbered anew on each printed page, so its mark in the text is kept with the page: «125-1», [125-1]. */
const keyed = {
  ar: (text, p) => text.replace(/«\s*(\d{1,2})\s*»/g, `«${p}-$1»`),
  en: (text, p) => text.replace(/\[(\d{1,2})\]|«(\d{1,2})»/g, (_, square, angle) => `[${p}-${square ?? angle}]`),
};

/** The Arabic and English of each printed page together. A page only one of them has joins the page before it. */
function pagesOf(unit, range) {
  const found = [];
  const add = (part, side) => {
    const id = segmentOf(part);
    let page = found.find((item) => item.id === id);
    if (!page) found.push(page = { id, p: pageOf(part.source), v: volumeOf(part.source), ar: '', en: '' });
    page[side] = `${page[side]} ${keyed[side](clean(part.text), page.p)}`.trim();
  };
  unit.arabic_parts.forEach((part) => add(part, 'ar'));
  unit.english_parts.forEach((part) => add(part, 'en'));
  found.sort((a, b) => a.v - b.v || a.p - b.p);
  const pages = [];
  for (const page of found) {
    const last = pages.at(-1);
    if (last && (!page.ar || !page.en || !last.ar || !last.en)) {
      last.ar = joinArabic(last.ar, page.ar, '');
      last.en = joinEnglish(last.en, page.en, '');
      last.on.push(page.p);
    } else pages.push({ ...page, on: [page.p] });
  }
  if (!range) return { pages };
  const { verses, ar, en } = splitVerses(pages[0].ar, pages[0].en, ...range);
  return { verses, pages: [{ ...pages[0], ar, en }, ...pages.slice(1)] };
}

const markOf = ({ p, n }) => `${p}-${n}`;
const MARK_AR = /«(\d+)-(\d+)»/g;
const MARK_EN = /\[(\d+)-(\d+)\]/g;
const marksIn = (text, mark) => [...text.matchAll(mark)].map((match) => `${match[1]}-${match[2]}`);

/** A page's text with its marks led to notes the surah has. A mark without one goes back to the bare number the edition prints, as «2». */
function settled(page, known) {
  const find = (p, n) => [p, ...page.on].map((at) => `${at}-${n}`).find((id) => known.has(id));
  const ar = page.ar.replace(MARK_AR, (_, p, n) => `«${find(p, n) ?? n}»`);
  const bare = new Set([...ar.matchAll(/«(\d+)»/g)].map((match) => match[1]));
  const en = page.en.replace(MARK_EN, (_, p, n) => {
    const id = find(p, n);
    return id ? `[${id}]` : bare.has(n) ? `«${n}»` : `[${n}]`;
  });
  /* Some pages of the English put a note's number in parentheses, as a verse's: it is a note's where the Arabic has one the English lacks. */
  const has = new Set(marksIn(en, MARK_EN));
  const lacking = marksIn(ar, MARK_AR).filter((id) => !has.has(id));
  return { ar, en: lacking.reduce((text, id) => {
    const shown = new RegExp(`\\(${id.split('-')[1]}\\)`, 'g');
    return (text.match(shown) ?? []).length === 1 ? text.replace(shown, `[${id}]`) : text;
  }, en) };
}

/* ── The notes under the text ────────────────────────────────────── */

const NOTE_NUMBER = /^\s*\d+\s*\.\s*(?:\(\s*\d+\s*\)\s*)?\.?\s*/;
const BY = {
  'Aḥmad ibn al-Munayyir': 'munayyir',
  'Muḥammad ʿUlyān al-Marzūqī': 'marzuqi',
  'Muḥammad ʿUlyān al-Marzūqī (ع)': 'marzuqi',
  'Muḥammad ʿUlyān al-Marzūqī; separate corrector addendum': 'marzuqi',
  'hadith source annotation; attribution not asserted': 'hadith',
  'unidentified marginal commentary': 'unsigned',
};
/* A page of notes by several hands is not given to one of them. */
const byOf = (attribution) => BY[attribution] ?? 'unsigned';

const makeNote = (n, p, by, ar, en) => ({ n, p, by, ar: clean(ar.replace(NOTE_NUMBER, '')), en: clean(en.replace(NOTE_NUMBER, '')) });

function noteOf(key) {
  const entry = master.apparatus_note_index[key];
  if (!entry) return blockNotes(key);
  const block = master.apparatus_blocks[entry.source_unit_id];
  return [makeNote(entry.note_number, pageOf(block.source), byOf(entry.attribution), block.arabic.slice(...entry.arabic_span), block.english.slice(...entry.english_span))];
}

/** Notes numbered 1, 2, 3 … in one text, apart. */
function numbered(text) {
  const starts = [];
  for (let from = 0, n = 1; ; n += 1) {
    const mark = new RegExp(`(?:^|\\s)${n}\\s*\\.\\s`, 'g');
    mark.lastIndex = from;
    if (!mark.exec(text)) break;
    starts.push(mark.lastIndex - `${n}. `.length);
    from = mark.lastIndex;
  }
  return starts.map((start, index) => text.slice(start, starts[index + 1]));
}

/** A page of notes the master's index leaves whole: divided where both languages number alike, else kept as one. */
function blockNotes(id) {
  const block = master.apparatus_blocks[id] ?? fail(`no notes ${id}`);
  const [ar, en] = [numbered(block.arabic), numbered(block.english)];
  const [p, by] = [pageOf(block.source), byOf(block.attribution)];
  if (ar.length && ar.length === en.length) return ar.map((text, index) => makeNote(index + 1, p, by, text, en[index]));
  return [{ n: 0, p, by, ar: clean(block.arabic), en: clean(block.english) }];
}

const added = new Map();
for (const { anchor_unit_id: anchor, source, notes } of master.print_only_apparatus) {
  added.set(anchor, [...(added.get(anchor) ?? []), ...notes.map((note) => ({ n: note.note_number, p: source.printed_page, by: 'print', ar: clean(note.arabic), en: clean(note.english) }))]);
}
const pageNotes = new Map();
for (const [key, route] of Object.entries(master.apparatus_display_index)) {
  if (route.mode === 'page_apparatus') pageNotes.set(route.display_surah, [...(pageNotes.get(route.display_surah) ?? []), ...noteOf(key)]);
}

/* ── A surah ─────────────────────────────────────────────────────── */

const textOf = (unit) => ({ p: pageOf(unit.arabic_parts[0].source), ...pagesOf(unit) });
const wordsIn = (text) => text.reduce((sum, [, en]) => sum + words(en), 0);
const ASKS = /ف[إا]ن قلت/g;
const asksIn = (text) => text.reduce((sum, [ar]) => sum + (ar.match(ASKS) ?? []).length, 0);

/** The verses a passage opens with: the master's correction of the printed heading, unless the text has all the heading names. */
function rangeOf(unit) {
  const printed = [unit.ayah_start, unit.ayah_end];
  const shown = [unit.display_ayah_start ?? printed[0], unit.display_ayah_end ?? printed[1]];
  const wider = printed[0] <= shown[0] && printed[1] >= shown[1];
  return wider && afterNumbers(unit.arabic_parts[0].text, ...printed) ? printed : shown;
}

function passageOf(unit) {
  const [from, to] = rangeOf(unit);
  const { verses, pages: all } = pagesOf(unit, [from, to]);
  const volume = volumeOf(unit.arabic_parts[0].source);
  const [pages, beyond] = [all.filter((page) => page.v === volume), all.filter((page) => page.v !== volume)];
  /* The source runs the title line of volume 4 on from the last passage of volume 3. The printers' lines on a volume are not his. */
  if (beyond.length > 1 || (beyond.length && !/^الجزء \S+$/.test(beyond[0].ar))) fail(`${unit.unit_id}: text runs into the next volume`);
  const printed = unit.arabic_parts.filter((part) => volumeOf(part.source) === volume).map((part) => pageOf(part.source));
  return {
    from, to, v: volume, p: printed[0], ...(printed.at(-1) !== printed[0] && { pEnd: printed.at(-1) }),
    ...(verses && { verses }), pages, notes: [...unit.notes.flatMap(noteOf), ...(added.get(unit.unit_id) ?? [])],
  };
}

const inOrder = (notes) => [...notes].sort((a, b) => a.p - b.p || a.n - b.n);

/**
 * The parts of a surah as the site reads them: each one's text in paragraphs,
 * and its notes. A note the master leaves with its printed page goes to the
 * one part that has its number.
 */
function settle(parts, loose) {
  const known = new Set([...parts.flatMap((part) => part.notes ?? []), ...loose].filter((note) => note.n).map(markOf));
  const texts = parts.map((part) => part.pages.map((page) => settled(page, known)));
  const marks = texts.map((pages) => new Set(pages.flatMap((page) => [...marksIn(page.ar, MARK_AR), ...marksIn(page.en, MARK_EN)])));
  const homeOf = (note) => {
    const homes = marks.flatMap((set, index) => (set.has(markOf(note)) ? [index] : []));
    return homes.length === 1 ? homes[0] : -1;
  };
  return {
    loose: loose.filter((note) => homeOf(note) < 0),
    parts: parts.map(({ pages, notes = [], ...part }, index) => {
      const all = inOrder([...notes, ...loose.filter((note) => homeOf(note) === index)]);
      return { ...part, t: paragraphsOf(texts[index], part.verses?.ar), ...(all.length && { notes: all }) };
    }),
  };
}

/** The passages each page of a surah holds, as [first, last + 1]. */
function divide(passageSizes, opening) {
  const sizes = passageSizes.map((size, index) => size + (index ? 0 : opening));
  const total = sizes.reduce((sum, size) => sum + size, 0);
  const target = total / Math.max(1, Math.ceil(total / PAGE_WORDS));
  const pages = [[0, 0]];
  let filled = 0;
  sizes.forEach((size, index) => {
    const begun = pages.length * target;
    /* A page opens before the passage that would take the last one further past its share than short of it. */
    if (pages.at(-1)[1] > pages.at(-1)[0] && filled + size / 2 > begun) pages.push([index, index]);
    pages.at(-1)[1] = index + 1;
    filled += size;
  });
  return pages;
}

mkdirSync(join(out, 'surahs'), { recursive: true });
const index = [];
for (const source of master.surahs) {
  const kinds = (kind) => source.sequence.filter((unit) => unit.kind === kind);
  const [end] = (source.end_matter ?? []).map((item) => {
    const p = pageOf(item.source);
    return { p, pages: [{ p, on: [p], ar: keyed.ar(clean(item.arabic), p), en: keyed.en(clean(item.english), p) }] };
  });
  const names = ['opening', 'end'];
  const prose = [textOf(kinds('prefatory')[0]), end];
  const commentary = kinds('commentary').filter((unit) => !unit.display_suppressed).map(passageOf);
  const { parts, loose } = settle([...prose.map((part) => part ?? { pages: [] }), ...commentary], pageNotes.get(source.surah) ?? []);
  const about = Object.fromEntries(names.flatMap((name, i) => (prose[i] ? [[name, parts[i]]] : [])));
  const passages = parts.slice(names.length);
  const sizes = passages.map((passage) => wordsIn(passage.t) + words(passage.verses?.en ?? ''));
  const opening = wordsIn(about.opening.t);
  const notes = [...parts.flatMap((part) => part.notes ?? []), ...loose];
  const surah = { n: source.surah, ...about, passages, ...(loose.length && { loose }) };
  writeFileSync(join(out, 'surahs', `${String(source.surah).padStart(3, '0')}.json`), `${JSON.stringify(surah)}\n`);
  index.push({
    n: source.surah, v: passages[0].v, p: about.opening.p, pEnd: passages.at(-1).pEnd ?? passages.at(-1).p,
    words: sizes.reduce((sum, size) => sum + size, opening), notes: notes.length,
    questions: passages.reduce((sum, passage) => sum + asksIn(passage.t), 0),
    /* One figure for each passage: 1 where he puts a question in it. */
    asks: passages.map((passage) => (asksIn(passage.t) ? 1 : 0)).join(''),
    spans: passages.map(({ from, to }) => [from, to]),
    pages: divide(sizes, opening),
  });
}

const prefacePages = master.author_preface.pages.map((page) => {
  const [ar, en] = [page.foot_note_arabic, page.foot_note_en].map((text) => numbered(text ?? ''));
  const p = pageOf(page.source);
  if (ar.length !== en.length) fail(`preface page ${p}: ${ar.length} Arabic notes, ${en.length} English`);
  return { p, on: [p], ar: keyed.ar(clean(page.text_arabic), p), en: keyed.en(clean(page.text_en), p), notes: ar.map((text, i) => makeNote(i + 1, p, 'marzuqi', text, en[i])) };
});
/* The Arabic runs on almost without a stop, so its paragraphs are set by hand. */
const PREFACE_OPENS = [
  ['والصلاة [والسلام]', 'Blessings [and peace]'],
  ['اعلم أنّ متن', 'Know that in the main body'],
  ['ثم إن أملأ العلوم', 'Now the science most replete'],
  ['ولقد رأيت إخواننا', 'I found that our brethren'],
  ['فلما صمم العزم', 'When my determination'],
];
const prefaceNotes = prefacePages.flatMap((page) => page.notes);
const prefaceKnown = new Set(prefaceNotes.map(markOf));
const preface = { t: paragraphsAt(prefacePages.map((page) => settled(page, prefaceKnown)), PREFACE_OPENS), notes: prefaceNotes };
writeFileSync(join(out, 'preface.json'), `${JSON.stringify(preface)}\n`);

const printed = new Set(master.surahs.flatMap((s) => s.sequence.flatMap((u) => u.arabic_parts.map((p) => `${p.source.volume}:${p.source.page}`))));
const { source_shamela_book_id: shamela, resolution } = master.metadata;
writeFileSync(join(out, 'index.json'), `${JSON.stringify({ shamela, resolution, pages: printed.size, surahs: index })}\n`);
const sum = (key) => index.reduce((total, surah) => total + surah[key], 0);
process.stdout.write(`${index.length} surahs, ${index.reduce((n, s) => n + s.spans.length, 0)} passages, ${sum('words')} English words, ${sum('notes')} notes, ${sum('questions')} questions, ${printed.size} printed pages, ${index.reduce((n, s) => n + s.pages.length, 0)} site pages\n`);
