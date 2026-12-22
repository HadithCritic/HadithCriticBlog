/* Writes al-Thawrī's Tafsīr as one data file from the supplied bilingual
   table, with the reports in the order of the manuscript.

     node scripts/tafsir/build-tafsir-thawri.mjs <Tafsir_Sufyan_al_Thawri_Bilingual_Master.csv>

   It writes src/data/tafsir/commentaries/thawri.json: the surahs under the
   headings the edition prints, each with its reports, one to a line, so a
   report can be found and corrected by hand. src/lib/tafsir-book.ts reads it.

   The table follows the printed edition, whose editor sorted the reports by
   verse. The order here is the one he recorded for the manuscript
   (lib/thawri-manuscript.mjs says how); each report keeps its printed number.
   The wording of the Arabic, the English and the translator's notes is copied
   as supplied; only British spellings are made American, as on the rest of the
   site (SPELLINGS lists them all). The modern editor's introduction and afterword, which the table
   also has in Arabic, are left out: they are not al-Thawrī's commentary. */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LABELS, MOVED, REPEATED } from './lib/thawri-manuscript.mjs';

const OUT = 'src/data/tafsir/commentaries/thawri.json';
const REPORTS = 911;

/** British spellings in the supplied English, and what the site writes. */
const SPELLINGS = {
  clamour: 'clamor', colour: 'color', favour: 'favor', fertilising: 'fertilizing', fulfil: 'fulfill', honour: 'honor', honoured: 'honored',
  judgement: 'judgment', licence: 'license', moustache: 'mustache', neighbouring: 'neighboring', realised: 'realized', recognise: 'recognize',
  signalled: 'signaled', sulphur: 'sulfur', traveller: 'traveler', travelling: 'traveling', vowelling: 'voweling',
};
const BRITISH = new RegExp(`\\b(?:${Object.keys(SPELLINGS).join('|')})\\b`, 'g');
const american = (text) => text.replace(BRITISH, (word) => SPELLINGS[word]);

const [source] = process.argv.slice(2);
if (!source) {
  process.stderr.write('Usage: node scripts/tafsir/build-tafsir-thawri.mjs <bilingual-master.csv>\n');
  process.exit(1);
}

/** Reads quoted CSV: fields may hold commas, line breaks and doubled quotes. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') { field += '"'; i += 1; }
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n') { rows.push([...row, field.replace(/\r$/, '')]); row = []; field = ''; }
    else field += char;
  }
  if (field || row.length) rows.push([...row, field]);
  const [head, ...body] = rows;
  return body.map((cells) => Object.fromEntries(head.map((name, i) => [name, (cells[i] ?? '').trim()])));
}

const place = ({ surah, at }) => `${surah}:${at}`;
const refs = (value) => value.split(';').filter(Boolean);

function toReport(row) {
  const n = Number(row.report_number);
  const printed = Number(row.surah_number);
  const moved = MOVED[n];
  const at = moved?.at ?? LABELS[n] ?? (Number(row.additional_source_number) || null);
  const cross = refs(row.cross_surah_refs);
  const verses = refs(row.display_verse_refs);
  const stated = row.display_index_status === 'explicit' || (!verses.length && cross.length > 0);
  return {
    surah: moved?.surah ?? printed,
    report: {
      n,
      at,
      ...(moved ? { printed } : {}),
      ...(REPEATED[n] ? { again: place(REPEATED[n]) } : {}),
      page: Number(row.printed_page_start),
      verses: verses.length ? verses : cross,
      ...(verses.length || cross.length ? (stated ? {} : { inferred: true }) : {}),
      ...(verses.length && cross.length ? { also: cross } : {}),
      ...(row.independent_translation_review_status.includes('uncertain') ? { unclear: true } : {}),
      ar: row.text_ar,
      en: american(row.text_en),
      ...(row.translator_note ? { note: american(row.translator_note) } : {}),
      ...(row.supplemental_text_en ? { addition: { ar: row.supplemental_text_ar, en: row.supplemental_text_en } } : {}),
    },
  };
}

const rows = parseCsv(readFileSync(resolve(source), 'utf8').replace(/^\uFEFF/, ''));
const placed = rows.filter((row) => row.record_type === 'report').map(toReport);
if (placed.length !== REPORTS || new Set(placed.map(({ report }) => report.n)).size !== REPORTS) {
  throw new Error(`Expected ${REPORTS} numbered reports, found ${placed.length}.`);
}

/* A report without a place in the manuscript stands last in its surah. */
const byPlace = (a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || a.n - b.n;
const surahs = rows
  .filter((row) => row.record_type === 'section_heading' && row.surah_number)
  .map((row) => {
    const n = Number(row.surah_number);
    return {
      n,
      heading: row.section_heading_ar.replace(/^\(|\)$/g, ''),
      reports: placed.filter(({ surah }) => surah === n).map(({ report }) => report).sort(byPlace),
    };
  });
const kept = surahs.reduce((sum, surah) => sum + surah.reports.length, 0);
if (kept !== REPORTS) throw new Error(`${REPORTS - kept} reports have no surah heading to stand under.`);

const lines = surahs.map(({ n, heading, reports }) => {
  const list = reports.map((report) => `    ${JSON.stringify(report)}`).join(',\n');
  return `  {"n": ${n}, "heading": ${JSON.stringify(heading)}, "reports": [\n${list}\n  ]}`;
});
writeFileSync(resolve(OUT), `{"id": "thawri", "surahs": [\n${lines.join(',\n')}\n]}\n`);
process.stdout.write(`${OUT}: ${kept} reports in ${surahs.length} surahs, ${Object.keys(MOVED).length} returned to their surah in the manuscript\n`);
