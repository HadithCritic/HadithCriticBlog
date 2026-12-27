/* Build al-Ṭabarī's Arabic for the Tafsir project: Shamela 7798, al-Turkī's
   edition (Dār Hajr, 2001), one CSV to a surah, already divided into passages.
   The structure of each passage is read by ./lib/tabari-arabic.mjs.

     src/data/tafsir/tabari/ar/NNN.json    surah > passage (its verses) > segments, with the editor's notes
     src/data/tafsir/tabari/ar/index.json  counts per surah
     docs/research/tafsir/tabari-arabic.json   what the rules could not settle

   Nothing is written if a passage does not give back every letter of its source.

   Usage: node scripts/tafsir/build-tafsir-tabari-arabic.mjs "<folder of CSVs>" [surah ...] */
import fs from 'node:fs';
import path from 'node:path';
import { bare, joinPages, joinedLetters, readNotes, readPassage, segmentLetters, skeleton, toRuns } from './lib/tabari-arabic.mjs';

const [folder, ...only] = process.argv.slice(2);
if (!folder) {
  console.error('Usage: node scripts/tafsir/build-tafsir-tabari-arabic.mjs <folder of CSVs> [surah ...]');
  process.exit(1);
}
const root = path.resolve(import.meta.dirname, '..', '..');
const out = path.join(root, 'src/data/tafsir/tabari/ar');
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const quran = read('src/data/quran/quran-verses.json');
const names = read('src/data/quran/quran-sura-names.json');
const wanted = new Set(only.map(Number));

/** RFC 4180 rows as objects. */
function* csvRows(text) {
  const pattern = /(?:"((?:[^"]|"")*)"|([^,"\r\n]*))(,|\r?\n|$)/y;
  pattern.lastIndex = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  let row = [];
  let header = null;
  while (pattern.lastIndex < text.length) {
    const [, quoted, bareCell, end] = pattern.exec(text) ?? (() => { throw new Error('The CSV cannot be read.'); })();
    row.push(quoted === undefined ? bareCell : quoted.replace(/""/g, '"'));
    if (end === ',') continue;
    if (header) yield Object.fromEntries(header.map((name, index) => [name, row[index]]));
    else header = row;
    row = [];
  }
}

/* The edition cites a surah by name, some by names other than those used now. */
const plain = (name) => bare(name).b.replace(/سورة\s+/, '').replace(/ة/g, 'ه').replace(/ؤ|ئ|ء/g, '').replace(/\s+/g, '').replace(/^ال/, '');
const OTHER_NAMES = { 'براءه': 9, 'براه': 9, 'بنياسرايل': 17, 'سبحان': 17, 'المومن': 40, 'حمالسجده': 41, 'السجده': 32, 'فصلت': 41, 'تنزيل': 32, 'الملايكه': 35, 'الدهر': 76, 'الانسان': 76, 'المطففين': 83, 'التطفيف': 83, 'المسد': 111, 'تبت': 111, 'النبا': 78, 'عم': 78, 'اقرا': 96, 'العلق': 96, 'القدر': 97, 'الشرح': 94, 'الانشراح': 94, 'المنمل': 27, 'القتال': 47, 'محمد': 47, 'الصف': 61, 'الحجرات': 49, 'الجاثيه': 45, 'الشريعه': 45, 'ياسين': 36, 'يس': 36, 'طه': 20, 'ص': 38, 'ق': 50, 'ن': 68, 'القلم': 68, 'لمتحرم': 66, 'لمتحريم': 66 };
const byName = new Map([...Object.entries(OTHER_NAMES).map(([name, n]) => [plain(name), n]), ...names.map((sura) => [plain(sura.ar), sura.n])]);
const missedNames = new Map();
const surahByName = (name) => {
  const n = byName.get(plain(name));
  if (!n && /^[\u0600-\u06ff\s]{2,18}$/.test(name)) missedNames.set(name, (missedNames.get(name) ?? 0) + 1);
  return n;
};
const lastWords = new Map(Object.entries(quran).map(([ref, verse]) => [ref, skeleton(verse.ar.replace(/[\u06d6-\u06ed]/g, '').trim().split(/\s+/).at(-1))]));
const endsVerse = (surah, n, word) => lastWords.get(`${surah}:${n}`) !== undefined && lastWords.get(`${surah}:${n}`) === skeleton(word);

const COUNT = (total, add) => { for (const [key, value] of Object.entries(add)) total[key] = (total[key] ?? 0) + value; };
const files = fs.readdirSync(folder).filter((file) => /^\d{3} .*\.csv$/.test(file)).sort();
const staged = path.join(root, 'node_modules/.cache/tafsir-tabari-ar');
fs.rmSync(staged, { recursive: true, force: true });
fs.mkdirSync(staged, { recursive: true });
const results = [];
const review = [];
const totals = {};
const failures = [];

for (const file of files) {
  const n = Number(file.slice(0, 3));
  if (wanted.size && !wanted.has(n)) continue;
  const passages = new Map();
  for (const row of csvRows(fs.readFileSync(path.join(folder, file), 'utf8'))) passages.set(row['Unit ID'], [...(passages.get(row['Unit ID']) ?? []), row]);
  const notes = [];
  const units = [];
  let words = 0;
  for (const [id, rows] of passages) {
    /* Notes of this passage, page by page. A note that runs over the page goes on where it stopped. */
    const own = [];
    const pages = rows.map((row) => {
      const { notes: found, carried } = readNotes(row['Editor footnotes']);
      if (carried) {
        const last = own.at(-1);
        if (last) last.text = `${last.text.replace(/\s*=\s*$/, '')} ${carried}`;
        else if (notes.length) notes.at(-1).x.push(` ${carried}`);
      }
      const placed = found.map((note) => {
        const at = own.push({ v: Number(row.Volume), p: Number(row['Printed page']), n: note.n, text: note.text }) - 1;
        return { n: note.n, at };
      });
      return { text: row['Arabic text'], notes: placed };
    });
    if (own.length > 0x1700) throw new Error(`${id}: more notes than there are signs for.`);
    const { text, stats: signs } = joinPages(pages, { endsVerse, surah: n, surahByName });
    const [first, last] = [rows[0], rows.at(-1)];
    const { segments, stats } = readPassage(text, { notes: own.map((note) => note.text), heading: first['Unit type'] === 'surah_introduction' ? '' : first['Heading or lemma Arabic'], surahByName });
    const [had, has] = [joinedLetters(text), segmentLetters(segments)];
    if (had !== has) {
      let i = 0;
      while (had[i] === has[i]) i++;
      failures.push(`${id} does not give back its source at letter ${i}: had "${had.slice(i - 20, i + 40)}", has "${has.slice(i - 20, i + 40)}".`);
    }
    const base = notes.length;
    notes.push(...own.map((note) => ({ v: note.v, p: note.p, n: note.n, x: toRuns(note.text.replace(/^=\s*|\s*=\s*$/g, ''), { surahByName }) })));
    COUNT(totals, stats);
    COUNT(totals, signs);
    if (stats.long || stats.unsure || stats.unsplit) review.push({ id, long: stats.long, unsurePoems: stats.unsure, reportsWithoutChain: stats.unsplit });
    words += text.split(/\s+/).filter((word) => /[\u0621-\u064a]/.test(word)).length;
    units.push({
      id: Number(id.split('.')[1]),
      ...(first['Ayah start'] ? { s: Number(first['Ayah start']), e: Number(first['Ayah end'] || first['Ayah start']) } : {}),
      k: { surah_introduction: 'intro', lemma: 'lemma', sub_lemma: 'sub' }[first['Unit type']],
      v: Number(first.Volume), p: Number(first['Printed page']),
      ...(last['Printed page'] !== first['Printed page'] || last.Volume !== first.Volume ? { vEnd: Number(last.Volume), pEnd: Number(last['Printed page']) } : {}),
      g: shift(segments, base),
    });
  }
  /* Written as it goes: the whole book does not fit in memory. It is put in place only when all of it is right. */
  fs.writeFileSync(path.join(staged, `${String(n).padStart(3, '0')}.json`), `${JSON.stringify({ n, units, notes })}\n`);
  const reports = units.reduce((sum, unit) => sum + unit.g.reduce((total, segment) => total + (segment.t === 'g' ? segment.r.length : 0), 0), 0);
  results.push({ n, words, notes: notes.length, passages: units.length, reports });
}

/** Notes are numbered within their passage while it is read; here through the surah. */
function shift(value, base) {
  if (!Array.isArray(value)) return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shift(item, base)])) : value;
  if (value[0] === 'n' && value.length === 2 && typeof value[1] === 'number') return ['n', value[1] + base];
  if (value[0] === 's' && value.length === 3) return ['s', shift(value[1], base), value[2] === null ? null : value[2] + base];
  return value.map((item) => shift(item, base));
}

if (failures.length) {
  console.error(failures.slice(0, 20).join('\n'));
  console.error(`${failures.length} passages do not give back their source. Nothing was written.`);
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });
for (const file of fs.readdirSync(staged)) fs.copyFileSync(path.join(staged, file), path.join(out, file));
if (!wanted.size) {
  fs.writeFileSync(path.join(out, 'index.json'), `${JSON.stringify(results)}\n`);
  fs.mkdirSync(path.join(root, 'docs/research/tafsir'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs/research/tafsir/tabari-arabic.json'), `${JSON.stringify({ totals, unknownSurahNames: [...missedNames].sort((a, b) => b[1] - a[1]), review }, null, 1)}\n`);
}
console.log(results.length, 'surahs', results.reduce((sum, s) => sum + s.words, 0), 'words', results.reduce((sum, s) => sum + s.notes, 0), 'notes');
console.log(totals);
console.log([...missedNames].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([a, b]) => `${a}=${b}`).join(' | '));
