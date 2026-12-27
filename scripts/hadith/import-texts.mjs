/**
 * Import the texts listed in src/data/hadith/library.json from the folder of
 * finalized compilations, which is only read.
 *
 *   node scripts/hadith/import-texts.mjs "<folder>" [slug ...]
 *
 * Each text becomes src/data/hadith/texts/<slug>.json, and
 * src/data/hadith/texts-index.json records the size of every text.
 * To add a text, list it in library.json and run this again.
 *
 * A text's entry can also say how its file is to be read:
 *   "notes"      the notes to publish, of "edition" and "translator" (both, if left out)
 *   "footnotes"  true where the edition's footnote numbers stand in the text
 *   "references" true where a modern editor's references and gradings do
 *   "parts"      false where the file's book column does not divide the work
 *   "speakers"   false where it does not say whose the remarks are
 *   "orderedSegments" true to import the losslessly checked ordered source table
 *   "recoverChains" true to recover source-confirmed independent boundaries and overrides
 * and "division" is what the site calls its books, where that is not "book".
 * Use --repair-chains for a targeted flat-source display repair that retains
 * unrelated existing reader records, even if the master has other newer edits.
 */
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseCsv } from './lib/csv.mjs';
import { clean } from './lib/segments.mjs';
import { sectionsOf } from './lib/records.mjs';
import { reviewedParts } from './lib/reviewed-segments.mjs';
import { prepareFlatSources } from './lib/source-overrides.mjs';
import { faithfulSections } from './lib/faithful-sections.mjs';

const LIBRARY = 'src/data/hadith/library.json';
const OUTPUT = 'src/data/hadith/texts';
const INDEX = 'src/data/hadith/texts-index.json';

const [folder, ...args] = process.argv.slice(2);
const repairChains = args.includes('--repair-chains');
const only = args.filter(arg => arg !== '--repair-chains');
if (!folder) throw new Error('Give the folder of finalized compilations: node scripts/hadith/import-texts.mjs "<folder>"');

const { texts } = JSON.parse(readFileSync(LIBRARY, 'utf8'));
const unknown = only.filter((slug) => !texts.some((text) => text.slug === slug));
if (unknown.length) throw new Error(`Not in ${LIBRARY}: ${unknown.join(', ')}`);

/** One record to a line, so a change to a text shows as the records it touches. */
function serialize({ sections, ...head }) {
  const records = (section) => section.records.map((record) => `      ${JSON.stringify(record)}`).join(',\n');
  const blocks = sections.map(({ records: _, ...section }, index) =>
    `    {${JSON.stringify(section).slice(1, -1)}, "records": [\n${records(sections[index])}\n    ]}`);
  return `{\n${Object.entries(head).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`).join('\n')}\n  "sections": [\n${blocks.join(',\n')}\n  ]\n}\n`;
}

const words = (records, language) => records
  .flatMap((record) => record.parts.map((part) => part[language]))
  .reduce((sum, text) => sum + text.split(/\s+/).filter(Boolean).length, 0);

/** During a display-only repair, retain unrelated preexisting reader data
 * even if a master has since received other editorial changes.
 */
function preserveUnrelated(text, proposed, manual) {
  const file=path.join(OUTPUT, text.slug+'.json');
  const existing=JSON.parse(readFileSync(file,'utf8')).sections;
  const ids=sections=>sections.map(s=>s.records.map(r=>r.id).join('|')).join('\n');
  if(ids(existing)!==ids(proposed))throw new Error('Cannot make a display-only repair across changed reading sections: '+text.slug);
  const blocks=proposed.flatMap(s=>s.records);
  const updates=new Map(blocks.map(r=>[r.id,r]));
  const count=(r,lang)=>r.parts.filter(p=>p.type==='isnad'&&p[lang]).length;
  return existing.map(section=>({...section,records:section.records.map(old=>{
    const next=updates.get(old.id);
    const oldA=count(old,'ar'),oldE=count(old,'en'),newA=count(next,'ar'),newE=count(next,'en');
    const gains=newA>=oldA&&newE>=oldE&&(newA>oldA||newE>oldE);
    if(!manual?.has(old.id)&&!(old.kind==='report'&&gains))return old;
    return {...old,parts:next.parts,...(next.independentSegments?{independentSegments:true}:{})};
  })}));
}

function importText(text) {
  const rawRows = parseCsv(readFileSync(path.join(folder, `${text.file}.csv`), 'utf8'));
  const { rows, manual } = prepareFlatSources(rawRows, text);
  const sidecar = text.orderedSegments ? parseCsv(readFileSync(path.join(folder, 'Supporting tables', text.file, 'Ordered segments.csv'), 'utf8')) : undefined;
  const imported = text.sourceFaithful
    ? faithfulSections(rows, sidecar, parseCsv(readFileSync(path.join(folder, 'Supporting tables', text.file, 'Headings.csv'), 'utf8')), text)
    : sectionsOf(rows, text, text.orderedSegments ? reviewedParts(rows, sidecar, { punctuationSpacing: text.slug === 'musnad-abi-yala', sourceSlug: text.slug }) : undefined, manual);
  const { warnings } = imported;
  const sections = repairChains && text.recoverChains ? preserveUnrelated(text, imported.sections, manual) : imported.sections;
  const records = sections.flatMap((section) => section.records);
  const count = (kind) => records.filter((record) => record.kind === kind).length;
  const [first] = rows;
  /* library.json gives the edition where the file has none, or words it for its editors. */
  const edition = { en: clean(first.edition_bibliography_en), ar: clean(first.edition_bibliography_ar), ...text.edition };

  writeFileSync(path.join(OUTPUT, `${text.slug}.json`), serialize({
    slug: text.slug,
    edition: { ...edition, url: clean(first.source_book_url) },
    sections,
  }));
  console.log(`${text.slug}: ${rows.length} rows, ${count('report')} reports, ${sections.length} sections`
    + (warnings.whole.length ? `; ${warnings.whole.length} given whole` : '')
    + (warnings.uncertain.length ? `; ${warnings.uncertain.length} uncertain chains` : '')
    + warnings.headings.map((heading) => `\n    heading printed as a record: ${heading}`).join(''));
  return {
    reports: count('report'),
    pages: count('prose'),
    books: new Set(sections.flatMap((section) => section.part?.en ?? [])).size,
    sections: sections.filter((section) => section.en).length,
    words: words(records, 'ar'),
  };
}

const chosen = only.length ? texts.filter((text) => only.includes(text.slug)) : texts;
const sizes = only.length ? JSON.parse(readFileSync(INDEX, 'utf8')) : {};
for (const text of chosen) sizes[text.slug] = importText(text);

/* A text taken out of the library takes its file with it. */
for (const file of only.length ? [] : readdirSync(OUTPUT)) {
  if (!texts.some((text) => `${text.slug}.json` === file)) rmSync(path.join(OUTPUT, file));
}
const ordered = Object.fromEntries(texts.map(({ slug }) => [slug, sizes[slug]]));
writeFileSync(INDEX, `${JSON.stringify(ordered, null, 2)}\n`);
