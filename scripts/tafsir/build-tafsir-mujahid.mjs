/* Writes Tafsīr Mujāhid as one data file, in the order of the transmitted book.

     node scripts/tafsir/build-tafsir-mujahid.mjs ["path/to/Tafsir Mujahid"] [--overwrite]

   The source is the folder of translation files made from Shamela book 12810
   (default: ~/Desktop/Tafsir/Tafsir Mujahid), one file to a surah, each row
   with its Arabic and its English. The result is src/data/tafsir/commentaries/mujahid.json:

     parts    the eight parts of the manuscript, with the report that opens
              each one. A part gives the whole chain of transmission again.
     surahs   the surahs under the headings the edition prints, each with its
              reports, one to a line, so a report can be found and corrected.

   A report is one chain with its comment. The rows of the source are not
   always that: some hold two or more reports and some hold half of one, cut at
   the end of a printed page. They are divided and joined here; no report is
   moved. The verses are a way into the book and not its order.

   The Arabic is copied as it stands. The English is copied but for the changes
   listed in lib/mujahid-source.mjs. The English in the data file was then read
   against the Arabic and corrected by hand (December 2026), so the data file is
   the master copy: --overwrite would undo those corrections. src/lib/tests/tafsir-mujahid.test.mjs guards its order and count. */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  AGREES, CONTINUED, DOUBTFUL, ENGLISH, ENGLISH_EVERYWHERE, PARTIAL_CHAIN, PART_HEADING, PART_OPENINGS, PLACES, REMARKS,
} from './lib/mujahid-source.mjs';
import { quotations, quran } from './lib/mujahid-verses.mjs';

const OUT = 'src/data/tafsir/commentaries/mujahid.json';
const args = process.argv.slice(2);
const source = resolve(args.find((arg) => !arg.startsWith('--')) ?? join(homedir(), 'Desktop', 'Tafsir', 'Tafsir Mujahid'));
if (existsSync(OUT) && !args.includes('--overwrite')) {
  process.stderr.write(`${OUT} exists and may hold corrections made by hand. Pass --overwrite to replace it.\n`);
  process.exit(1);
}

const book = quran();
const tidy = (text) => text.replace(/[\u200c\u200d]/g, '').replace(/\s+/g, ' ').trim();

/* ── Rows ────────────────────────────────────────────────────────── */

function englishOf(index, text) {
  let en = text;
  for (const [wrong, right] of ENGLISH[index] ?? []) {
    if (!en.includes(wrong)) throw new Error(`Row ${index}: the English no longer has “${wrong}”.`);
    en = en.replace(wrong, right);
  }
  const [remark] = REMARKS[index] ?? [];
  if (remark && !en.includes(remark)) throw new Error(`Row ${index}: the translator's remark is not there.`);
  if (remark) en = en.replace(remark, '');
  return tidy(ENGLISH_EVERYWHERE.reduce((done, [wrong, right]) => done.replace(wrong, right), en));
}

const rows = readdirSync(source)
  .filter((name) => /^\d{3}_.*\.json$/.test(name))
  .sort()
  .flatMap((name) => {
    const file = JSON.parse(readFileSync(join(source, name), 'utf8').replace(/^\uFEFF/, ''));
    return file.segments.map((row) => ({
      surah: file.surah.number,
      index: row.source_index,
      page: Number(row.page),
      heading: row.record_type === 'surah_heading',
      ar: tidy(row.arabic_text),
      en: englishOf(row.source_index, row.english_text),
    }));
  });
rows.forEach((row, i) => {
  if (row.index !== i + 1) throw new Error(`Row ${i + 1} is missing or out of order (found ${row.index}).`);
});

/* ── Reports ─────────────────────────────────────────────────────── */

const V = '[\\u064b-\\u0652\\u0670\\u0640]*';
const ar = (word) => [...word].map((letter) => (letter === ' ' ? '\\s+' : letter + V)).join('');
const either = (words) => `(?:${words.map(ar).join('|')})`;
const TOLD = either(['أنبأنا', 'أخبرنا', 'حدثنا', 'أنبأ', 'أنا', 'ثنا', 'نا']);
/* The chain every report opens with: ʿAbd al-Raḥmān, from Ibrāhīm. */
const CHAIN_AR = new RegExp(`(?<!\\S)${TOLD}\\s+${ar('عبد الرحمن')}\\s*[،,]?\\s*(?:${ar('قال')}\\s*:?\\s*)?${TOLD}\\s+${ar('إبراهيم')}`, 'g');
const CHAIN_EN = /ʿ?Abd al-Ra[hḥ]m[aā]n (?:informed|related|narrated)(?: to)? us(?:, (?:saying|he said))?[:;,] Ibr[aā]h[iī]m /g;
const PAGE_AR = /⦗ص: (\d+)⦘/g;
const PAGE_EN = /⦗p\. (\d+)⦘/g;

/** Cuts a row before each chain after the first. */
function divide(text, chain) {
  const starts = [...text.matchAll(chain)].map((found) => found.index).filter((at) => at > 0);
  return [0, ...starts].map((at, i, all) => text.slice(at, all[i + 1]).trim());
}

const problems = [];
/** The reports of a row; a page mark between two reports becomes the page of the second. */
function reportsOf(row) {
  const arabic = divide(row.ar, CHAIN_AR);
  const english = divide(row.en, CHAIN_EN);
  if (arabic.length !== english.length) problems.push(`row ${row.index}: ${arabic.length} reports in Arabic, ${english.length} in English`);
  let page = row.page;
  return arabic.map((text, i) => {
    const start = page;
    const marks = [...text.matchAll(PAGE_AR)].map(([, n]) => Number(n));
    page = marks.at(-1) ?? page;
    const last = /\s*⦗ص: (\d+)⦘$/.exec(text);
    const end = last ? (marks.at(-2) ?? start) : page;
    return {
      surah: row.surah,
      rows: [row.index],
      page: start,
      ...(end > start ? { pageEnd: end } : {}),
      ar: text.replace(/\s*⦗ص: \d+⦘$/, ''),
      en: (english[i] ?? '').replace(/\s*⦗p\. \d+⦘$/, ''),
    };
  });
}

/* The supplied English often sets ﷺ where the Arabic says only عليه السلام.
   Each symbol is matched to the Arabic formula in the same place. */
const FORMULA = new RegExp(`${ar('صلى الله عليه وسلم')}|${ar('صلى الله عليه')}|${ar('عليه السلام')}`, 'g');
function honorifics(report) {
  const formulas = [...report.ar.matchAll(FORMULA)].map(([words]) => (new RegExp(`^${ar('عليه')}`).test(words) ? 'ؑ' : 'ﷺ'));
  const symbols = report.en.match(/[ﷺؑ]/g) ?? [];
  if (symbols.length !== formulas.length) return report;
  let i = 0;
  return { ...report, en: report.en.replace(/[ﷺؑ]/g, () => formulas[i++]) };
}

const reports = [];
for (const row of rows) {
  if (row.heading || row.index === PART_HEADING) continue;
  if (CONTINUED.has(row.index)) {
    const before = reports.pop();
    reports.push({
      ...before,
      rows: [...before.rows, row.index],
      pageEnd: row.page,
      ar: `${before.ar} ⦗ص: ${row.page}⦘ ${row.ar}`,
      en: `${before.en} ⦗p. ${row.page}⦘ ${row.en}`,
    });
  } else reports.push(...reportsOf(row).map(honorifics));
}

/* ── Verses ──────────────────────────────────────────────────────── */

const span = (surah, [from, to]) => Array.from({ length: to - from + 1 }, (_, i) => `${surah}:${from + i}`);
const verseOf = (ref) => Number(ref.split(':')[1]);
const covers = (verse) => ([from, to]) => from <= verse && verse <= to;

/** The one place a wording has in the surah, or none if it has several. */
const only = (quote, surah) => {
  const found = book.places(quote, surah);
  return found.length === 1 ? found[0] : null;
};

/* Verses the wording fixes beyond doubt, to judge the others by. */
const fixed = reports.map(({ surah, ar: text }) => {
  const [first] = quotations(text).map(({ quote }) => only(quote, surah)).filter(Boolean);
  return first?.[0] ?? null;
});
function around(i) {
  const near = (step) => {
    for (let at = i + step; reports[at]?.surah === reports[i].surah; at += step) if (fixed[at]) return fixed[at];
    return null;
  };
  return [near(-1), near(1)];
}
/** Of several places in the surah, the one its neighbors point to; null if they do not decide. */
function fitting(places, i) {
  const [before, after] = around(i);
  if (before === null || after === null || before > after) return null;
  const inside = places.filter(([from]) => from >= before && from <= after);
  return inside.length === 1 ? inside[0] : null;
}

/** Where one quotation belongs, and what is wrong with the reference printed for it. */
function placeQuotation({ quote, surah: name, verse }, i) {
  const { surah } = reports[i];
  const here = book.places(quote, surah);
  const tagged = name ? book.surahNumber(name) : null;
  const printed = tagged && verse ? `${tagged}:${verse}` : null;
  const settled = PLACES[`${reports[i].rows[0]} ${printed}`];
  if (settled) return { surah, refs: [settled], printed };
  if (tagged === surah && verse) {
    const at = here.find(covers(verse));
    const better = here.length > 1 && !(at && at === fitting([at], i)) ? fitting(here, i) : null;
    if (better && !covers(verse)(better)) return { surah, refs: span(surah, better), printed };
    if (at) return { surah, refs: span(surah, at) };
    return here.length === 1 ? { surah, refs: span(surah, here[0]), printed } : { surah, refs: [printed], unmatched: quote };
  }
  if (here.length) {
    const at = fitting(here, i) ?? here[0];
    const sure = here.length === 1 || Boolean(fitting(here, i));
    return { surah, refs: span(surah, at), ...(printed ? { printed } : { supplied: true }), ...(sure ? {} : { open: true }) };
  }
  if (printed) {
    const at = book.places(quote, tagged).find(covers(verse));
    return at ? { surah: tagged, refs: span(tagged, at) } : { surah: tagged, refs: [printed], unmatched: quote };
  }
  const elsewhere = book.anywhere(quote);
  if (elsewhere.length === 1) return { surah: elsewhere[0].surah, refs: span(elsewhere[0].surah, [elsewhere[0].from, elsewhere[0].to]), supplied: true };
  return { surah, refs: [], ...(name ? {} : { unmatched: quote }) };
}

const unique = (list) => [...new Set(list)];
const LIKE = /مثله|مثل ذلك/;

const placed = [];
reports.forEach((report, i) => {
  const { surah } = report;
  const found = quotations(report.ar).map((quotation) => placeQuotation(quotation, i));
  const own = unique(found.filter((item) => item.surah === surah).flatMap((item) => item.refs)).sort((a, b) => verseOf(a) - verseOf(b));
  const also = unique(found.filter((item) => item.surah !== surah).flatMap((item) => item.refs));
  const previous = placed.at(-1);
  /* "The like of it" explains what the report before it explains, and so does a second opinion from the same row. */
  const follows = !own.length && previous?.surah === surah && (LIKE.test(report.ar.replace(/[\u064b-\u0652]/g, '')) || report.rows[0] === previous.rows[0]);
  const verses = follows ? previous.verses : own;
  const supplied = follows || (own.length > 0 && found.filter((item) => item.surah === surah && item.refs.length).every((item) => item.supplied));
  const check = [
    ...found.filter((item) => item.printed).map((item) => `verse: the source has [${item.printed}], the wording is ${item.refs.length > 1 ? `${item.refs[0]}-${verseOf(item.refs.at(-1))}` : item.refs[0]}${item.open ? ' or another verse of this surah' : ''}`),
    ...found.filter((item) => item.unmatched && !AGREES.has(report.rows[0])).map((item) => `wording: {${item.unmatched}} does not match the text of the verse`),
    ...(DOUBTFUL[report.rows[0]] ? [`translation: ${DOUBTFUL[report.rows[0]]}`] : []),
    ...(PARTIAL_CHAIN[report.rows[0]] ? [`chain: ${PARTIAL_CHAIN[report.rows[0]]}`] : []),
  ];
  placed.push({ ...report, verses, supplied, also, check });
});

/* ── The file ────────────────────────────────────────────────────── */

const counts = new Map();
const numbered = placed.map((report, i) => {
  const at = (counts.get(report.surah) ?? 0) + 1;
  counts.set(report.surah, at);
  const note = report.rows.map((row) => REMARKS[row]?.[1]).filter(Boolean).join(' ');
  return {
    surah: report.surah,
    line: {
      n: i + 1,
      at,
      page: report.page,
      ...(report.pageEnd ? { pageEnd: report.pageEnd } : {}),
      rows: report.rows,
      verses: report.verses,
      ...(report.supplied ? { inferred: true } : {}),
      ...(report.also.length ? { also: report.also } : {}),
      ar: report.ar,
      en: report.en,
      ...(note ? { note } : {}),
      ...(report.check.length ? { check: report.check } : {}),
    },
  };
});

const partHeading = rows.find((row) => row.index === PART_HEADING);
const parts = PART_OPENINGS.map((row, i) => {
  const opening = numbered.find(({ line }) => line.rows[0] === row);
  const closing = i + 1 < PART_OPENINGS.length ? numbered.findIndex(({ line }) => line.rows[0] === PART_OPENINGS[i + 1]) : numbered.length;
  const last = numbered[closing - 1].line;
  return {
    n: i + 1, surah: opening.surah, from: opening.line.n, to: last.n, page: opening.line.page, pageEnd: last.pageEnd ?? last.page,
    ...(row === PART_HEADING + 1 ? { heading: partHeading.ar } : {}),
  };
});
const surahs = rows.filter((row) => row.heading).map((row) => ({
  n: row.surah,
  heading: row.ar,
  headingEn: row.en,
  page: row.page,
  reports: numbered.filter(({ surah }) => surah === row.surah).map(({ line }) => line),
}));

if (problems.length) throw new Error(`The two languages do not divide alike:\n  ${problems.join('\n  ')}`);
const kept = surahs.reduce((sum, surah) => sum + surah.reports.length, 0);
if (kept !== numbered.length) throw new Error(`${numbered.length - kept} reports have no surah heading to stand under.`);

const edition = {
  editor: 'محمد عبد السلام أبو النيل', publisher: 'دار الفكر الإسلامي الحديثة، مصر', year: '1410/1989', shamela: 12810, pages: [193, 762],
};
const list = (items) => items.map((item) => `    ${JSON.stringify(item)}`).join(',\n');
writeFileSync(resolve(OUT), [
  '{"id": "mujahid",',
  ` "edition": ${JSON.stringify(edition)},`,
  ` "parts": [\n${list(parts)}\n  ],`,
  ' "surahs": [',
  surahs.map(({ reports: lines, ...head }) => `  {${JSON.stringify(head).slice(1, -1)}, "reports": [\n${list(lines)}\n  ]}`).join(',\n'),
  ']}',
  '',
].join('\n'));
process.stdout.write(`${OUT}: ${kept} reports from ${rows.length} rows, ${surahs.length} surahs, ${parts.length} parts, ${numbered.filter(({ line }) => line.check).length} marked to check\n`);
