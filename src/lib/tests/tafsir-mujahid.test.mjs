/**
 * Tafsīr Mujāhid in one file (src/data/tafsir/commentaries/mujahid.json). It is corrected
 * by hand, so these tests hold what a correction must not disturb: every row
 * of the source is there once and in the book's order, both languages are
 * present and divide at the same pages, and every verse named exists.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadTafsirBook } from '../tafsir-book.ts';
import { lemmaOf, runningHtml, sectionsOf, throughAuthor, verseSpan } from '../tafsir-book-sections.ts';
import { htmlText } from '../html-text.mjs';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const book = json('src/data/tafsir/commentaries/mujahid.json');
const collation = json('src/data/tafsir/mujahid-collation.json');
const names = json('src/data/quran/quran-sura-names.json');
const all = book.surahs.flatMap((surah) => surah.reports.map((report) => ({ surah: surah.n, ...report })));
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const marks = (text, letter) => [...text.matchAll(new RegExp(`⦗${letter}[:.] (\\d+)⦘`, 'g'))].map(([, page]) => Number(page));
const bare = (text) => text.replace(/[\u064b-\u0652\u0670\u0640]/g, '');

test('the reports are numbered through the book and within each surah', () => {
  assert.deepEqual(all.map(({ n }) => n), range(1, 2168));
  for (const { n, reports } of book.surahs) assert.deepEqual(reports.map(({ at }) => at), range(1, reports.length), `surah ${n}`);
});

test('every surah but al-Kāfirūn has its heading and its reports', () => {
  assert.deepEqual(book.surahs.map(({ n }) => n), range(1, 114).filter((n) => n !== 109));
  for (const surah of book.surahs) assert.ok(surah.heading && surah.reports.length, `surah ${surah.n}`);
});

test('no row of the source is lost or moved', () => {
  const rows = all.flatMap((report) => report.rows);
  assert.deepEqual(rows, [...rows].sort((a, b) => a - b));
  /* Left over are the 113 surah headings and the heading repeated at the fifth part. */
  assert.equal(range(1, 2234).filter((row) => !rows.includes(row)).length, 114);
});

test('the eight parts of the manuscript follow on from each other, each with its full chain', () => {
  assert.equal(book.parts.length, 8);
  book.parts.forEach((part, i) => {
    assert.equal(part.from, i ? book.parts[i - 1].to + 1 : 1);
    const opening = all[part.from - 1];
    assert.equal(opening.surah, part.surah);
    assert.match(bare(opening.ar), /^أخبرنا الشيخ/);
  });
  assert.equal(book.parts.at(-1).to, all.length);
});

test('both languages are there and turn the page together', () => {
  let page = 0;
  for (const report of all) {
    assert.ok(report.ar && report.en, `report ${report.n}`);
    const pages = marks(report.ar, 'ص');
    assert.deepEqual(marks(report.en, 'p'), pages, `report ${report.n}`);
    assert.equal(report.pageEnd ?? report.page, pages.at(-1) ?? report.page, `report ${report.n}`);
    assert.ok(report.page >= page, `report ${report.n} goes back a page`);
    page = report.pageEnd ?? report.page;
  }
});

test('a report holds one chain, and each language has it', () => {
  const chain = /(?:أنا|أنبأ|أنبأنا|أخبرنا|ثنا) عبد الرحمن\s*،?\s*(?:قال\s*:?\s*)?(?:نا|ثنا|حدثنا) إبراهيم/g;
  for (const report of all) {
    assert.ok((bare(report.ar).match(chain) ?? []).length <= 1, `report ${report.n}`);
    assert.ok((report.en.match(/Abd al-Ra[hḥ]m[aā]n informed us/g) ?? []).length <= 1, `report ${report.n}`);
  }
});

test('every verse named exists, and a report is placed under its own surah', () => {
  for (const { n, surah, verses, also = [] } of all) {
    for (const ref of [...verses, ...also]) {
      const [s, v] = ref.split(':').map(Number);
      assert.ok(v >= 1 && v <= names[s - 1].verses, `report ${n}: ${ref}`);
    }
    assert.ok(verses.every((ref) => ref.startsWith(`${surah}:`)), `report ${n}`);
    assert.ok(also.every((ref) => !ref.startsWith(`${surah}:`)), `report ${n}`);
  }
});

test('the text agrees with the comparison made with the printed book', () => {
  assert.equal(book.edition.scan, collation.scan);
  for (const { report, page, action } of collation.readings) {
    const found = all[report - 1];
    assert.ok(page >= found.page && page <= (found.pageEnd ?? found.page), `report ${report}`);
    assert.ok(['printed', 'citation', 'kept'].includes(action), `report ${report}`);
  }
  /* No verse number in the print turned out to be wrong. */
  assert.ok(all.every(({ check = [] }) => !check.some((line) => line.startsWith('verse:'))));
  assert.deepEqual(book.parts.map(({ colophon }) => colophon?.page), [277, 359, 430, 499, 562, 629, 697, undefined]);
});

test('a surah is divided by the verses cited without moving or losing a report', () => {
  for (const surah of loadTafsirBook('mujahid').surahs) {
    const sections = sectionsOf(surah);
    const inOrder = sections.flatMap(({ groups }) => groups.flatMap(({ reports }) => reports.map(({ n }) => n)));
    assert.deepEqual(inOrder, surah.reports.map(({ n }) => n), `surah ${surah.n}`);
    for (const { title, groups } of sections) {
      const cited = new Set(groups.flatMap(({ reports }) => reports.map(({ verses }) => verses.join())).filter(Boolean));
      assert.ok(cited.size <= 1, `surah ${surah.n}, ${title} has reports on different verses`);
    }
  }
});

test('a verse the book returns to later opens a section of its own', () => {
  const report = (n, verse) => ({ n, at: n, page: 1, verses: verse ? [`2:${verse}`] : [], ar: 'x', en: 'x' });
  const sections = sectionsOf({ n: 2, heading: '', reports: [report(1), report(2, 5), report(3), report(4, 7), report(5, 5)] });
  assert.deepEqual(sections.map(({ title }) => title), ['Opening', 'Verse 5', 'Verse 7', 'Verse 5']);
  assert.deepEqual(sections[1].groups.flatMap(({ reports }) => reports.map(({ n }) => n)), [2, 3]);
  assert.equal(verseSpan([16, 17]), '16–17');
  assert.equal(verseSpan([3, 5, 6]), '3, 5–6');
});

test('every report not from Mujāhid says whose it is', () => {
  const by = (n) => all[n - 1].by;
  assert.equal(all.filter((report) => report.by).length, 414);
  assert.deepEqual([4, 250, 824, 2141].map(by), [undefined, 'al-Hasan', 'Ibn Masud', 'Ikrima and Mujahid']);
  assert.equal(throughAuthor(all[249], 'Mujahid'), false);
  for (const { n, by: name } of all) assert.ok(name === undefined || (name && name !== 'Mujahid'), `report ${n}`);
});

test('a report runs on over the page turns with every word in place', () => {
  const words = (text) => text.replace(/⦗[^⦘]*⦘/g, ' ').replace(/\[[^\]]*\d\]/g, ' ').replace(/[\u0611-\u0613]/g, ' ').match(/[\p{L}\p{M}]+/gu) ?? [];
  const shown = (html) => words(htmlText(html.replace(/<span class="tb-marker">[^<]*<\/span>/g, ' ')).replace(/\((?:peace be upon him|God have mercy on him|God be pleased with him)\)/g, ' '));
  for (const report of all) {
    const html = runningHtml(report);
    assert.deepEqual(shown(html.ar), words(report.ar), `report ${report.n}`);
    assert.deepEqual(shown(html.en), words(report.en), `report ${report.n}`);
    assert.doesNotMatch(html.ar + html.en, /⦗/, `report ${report.n}`);
  }
});

test('a heading is the phrase as the book quotes it', () => {
  assert.equal(lemmaOf(all[3]).en, 'and when they are alone with their devils');
  for (const report of all.filter((item) => lemmaOf(item))) {
    const { ar } = lemmaOf(report);
    assert.ok(report.ar.replace(/⦗[^⦘]*⦘/g, ' ').replace(/\s+/g, ' ').includes(ar), `report ${report.n}`);
  }
});
