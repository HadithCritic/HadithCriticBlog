/* Writes src/data/tafsir/tafsir-coverage.json: for each commentary on the Tafsir
   front page, how much of the Arabic there is and how much of it the site has
   in English. The front page draws its progress bars from this file.

     node scripts/tafsir/build-tafsir-coverage.mjs [path/to/Tafsir al-Tabari]

   Where the numbers come from:

   - al-Ṭabarī: translation_progress_audit.json in the al-Ṭabarī folder of the
     tafsir library (default: ~/Desktop/Tafsir/Tafsir al-Tabari). It counts the
     Arabic edition's commentary passages and editor's notes and how many of
     each have English.
   - Mujāhid and al-Thawrī: the reports in src/data/tafsir/commentaries/.
   - al-Zamakhsharī: the passages of src/data/tafsir/zamakhshari/, written by
     build-tafsir-kashshaf.mjs from the reviewed master, all of it translated. */

import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const tabariDir = resolve(process.argv[2] ?? join(homedir(), 'Desktop', 'Tafsir', 'Tafsir al-Tabari'));
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));

function reportsOfBook(id) {
  const reports = json(resolve('src/data/tafsir/commentaries', `${id}.json`)).surahs.flatMap((surah) => surah.reports);
  return { unit: 'report', arabic: reports.filter((report) => report.ar).length, english: reports.filter((report) => report.en).length };
}

const audit = json(join(tabariDir, 'translation_progress_audit.json')).summary;
const tabariIndex = json(resolve('src/data/tafsir/tabari/index.json'));
const kashshaf = json(resolve('src/data/tafsir/zamakhshari/index.json'));
const passages = kashshaf.surahs.reduce((sum, surah) => sum + surah.spans.length, 0);

const coverage = {
  tabari: {
    unit: 'passage',
    arabic: audit.commentary_total_units,
    english: audit.commentary_coverage_units,
    surahs: { arabic: audit.surahs, english: tabariIndex.surahs.length },
    notes: { arabic: audit.surah_source_footnotes_total, english: audit.editor_footnotes_translated },
  },
  mujahid: reportsOfBook('mujahid'),
  thawri: reportsOfBook('thawri'),
  zamakhshari: {
    unit: 'passage',
    arabic: passages,
    english: passages,
    surahs: { arabic: kashshaf.surahs.length, english: kashshaf.surahs.length },
  },
};

writeFileSync(resolve('src/data/tafsir/tafsir-coverage.json'), `${JSON.stringify(coverage, null, 1)}\n`);
for (const [id, c] of Object.entries(coverage)) {
  process.stdout.write(`${id}: ${c.english} of ${c.arabic} ${c.unit}s (${Math.floor((c.english / c.arabic) * 100)}%)\n`);
}
