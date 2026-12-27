/**
 * A commentary read as a book keeps its author's order and every word of its
 * reports. These tests hold al-Thawrī's file to the edition's own count and to
 * the order its labels and footnotes record, and check that marking up a
 * report never changes its text, in his book or in Mujāhid's
 * (tafsir-mujahid.test.mjs holds the order and count of that one).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  arabicHtml, authorityOf, chainLength, commentOf, englishHtml, hasChain, loadTafsirBook, partsOf, placedReports, sharedPlaces, surahOf, surahsByPart,
  verseHref, versesOf,
} from '../tafsir-book.ts';
import { htmlText } from '../html-text.mjs';
import { STRIP_WIDTH, orderFigure, reportMarks, surahStrip } from '../tafsir-book-figure.ts';

const book = loadTafsirBook('thawri');
const all = placedReports(book);
const report = (n) => all.find((placed) => placed.report.n === n);

test('every report of the edition is there once, with both languages', () => {
  assert.deepEqual(all.map((placed) => placed.report.n).sort((a, b) => a - b), Array.from({ length: 911 }, (_, i) => i + 1));
  for (const { report: item } of all) assert.ok(item.ar && item.en, `report ${item.n}`);
  assert.equal(book.surahs.length, 49);
});

test('the reports stand in the order of the manuscript, not of the verses', () => {
  const baqara = surahOf(book, 2).reports;
  assert.deepEqual(baqara.slice(0, 2).map((item) => item.n), [126, 50], 'the words the editor quotes as its surviving opening');
  assert.equal(book.surahs.at(-1).reports.at(-1).n, 911);
  for (const surah of book.surahs) {
    const places = surah.reports.map((item) => item.at ?? Infinity);
    assert.deepEqual(places, [...places].sort((a, b) => a - b), `surah ${surah.n}`);
  }
});

test('a report the edition moved is back under the surah its footnote names', () => {
  assert.equal(all.filter((placed) => placed.report.printed).length, 44);
  assert.equal(report(153).surah, 2);
  assert.equal(report(153).report.printed, 3);
  assert.deepEqual(report(153).report.verses, ['3:97']);
});

test('places the edition prints twice are kept and can be named', () => {
  assert.deepEqual(sharedPlaces(surahOf(book, 2)).get(109), [2, 130]);
  assert.equal([...book.surahs].reduce((sum, surah) => sum + sharedPlaces(surah).size, 0), 18);
});

test('a verse lists its reports wherever they stand, its own surah first', () => {
  const pilgrimage = versesOf(book, 3).find((entry) => entry.verse === 97);
  assert.ok(pilgrimage.reports.some((placed) => placed.surah === 2 && placed.report.n === 153));
  for (const surah of book.surahs) {
    const entries = versesOf(book, surah.n);
    assert.deepEqual(entries.map((entry) => entry.verse), entries.map((entry) => entry.verse).sort((a, b) => a - b));
    for (const { reports } of entries) {
      const away = reports.map((placed) => placed.surah !== surah.n);
      assert.deepEqual(away, [...away].sort((a, b) => a - b));
    }
  }
  assert.equal(verseHref('thawri', 15, 87), '/projects/tafsir/thawri/15/#v87');
});

test('a chain is told apart from Sufyān speaking for himself', () => {
  assert.equal(hasChain(report(50).report), true);
  assert.equal(authorityOf(report(50).report), 'Mujahid');
  assert.equal(report(50).report.en.slice(0, chainLength(report(50).report)), 'Sufyan, from Mansur ibn al-Mu\'tamir, from Mujahid');
  for (const n of [25, 95, 505]) assert.equal(hasChain(report(n).report), false, `report ${n}`);
  for (const { report: item } of all.filter((placed) => hasChain(placed.report))) assert.ok(chainLength(item) > 0, `report ${item.n}`);
});

test('marking up a report leaves its words as they are', () => {
  for (const { report: item } of all) {
    assert.equal(htmlText(arabicHtml(item.ar)), item.ar);
    /* In English the ornate parentheses are turned to face the words. */
    const turned = item.en.replace(/﴿([^﴾]*)﴾/g, '\uFD3E$1\uFD3F');
    assert.equal(htmlText(englishHtml(item)), turned);
  }
  assert.equal(htmlText(arabicHtml('<b>&')), '<b>&');
});

test('the figures draw every report', () => {
  const strip = surahStrip(book, 2);
  assert.equal(strip.x, 0);
  assert.ok(strip.width > 0 && strip.width < STRIP_WIDTH);
  const marks = reportMarks(surahOf(book, 2).reports, hasChain);
  assert.equal(marks.width, 134);
  assert.equal((marks.tall + marks.short).match(/M/g).length, 134);
  const order = orderFigure(surahOf(book, 2), 286);
  assert.equal(order.points.length + order.left, 134);
  assert.equal(order.sorted.length, order.points.length);
  for (const { x, y } of order.points) assert.ok(x > 0 && x < 1 && y > 0 && y < 1);
});

const mujahid = loadTafsirBook('mujahid');
const taught = placedReports(mujahid).map((placed) => placed.report);

test('Mujāhid\'s chain is set apart, and the last name in it is the speaker', () => {
  const chain = (n) => taught[n - 1].en.slice(0, chainLength(taught[n - 1]));
  assert.equal(chain(15), 'Abd al-Rahman informed us, saying: Ibrahim informed us, saying: Adam informed us, saying: Warqa related to us, from Ibn Abi Najih, from Mujahid');
  assert.equal(authorityOf(taught[14]), 'Mujahid');
  assert.match(chain(1), /from Abu Abd al-Rahman al-Sulami$/, 'the chain that opens the book, which quotes nothing');
  assert.equal(authorityOf(taught[2138]), 'Abu al-Aliya', 'a chain that ends "I asked Abu al-Aliya"');
  assert.deepEqual(taught.filter((item) => !hasChain(item)).map((item) => item.n), [2, 180, 1198], 'the three without one in the source');
  for (const item of taught.filter(hasChain)) {
    assert.ok(chainLength(item) > 0, `report ${item.n}`);
    assert.doesNotMatch(item.en.slice(0, chainLength(item)), /["{]/, `report ${item.n}`);
    assert.ok(authorityOf(item), `report ${item.n}`);
  }
});

test('marking up Mujāhid\'s reports turns braces and page marks and nothing else', () => {
  const page = (text) => text.replace(/⦗([^⦘]*)⦘/g, '[$1]');
  for (const item of taught) {
    assert.equal(htmlText(englishHtml(item)), page(item.en.replace(/\{([^}]*)\}/g, '\uFD3E$1\uFD3F')), `report ${item.n}`);
    assert.equal(htmlText(arabicHtml(item.ar)), page(item.ar.replace(/\{([^}]*)\}/g, '\uFD3F$1\uFD3E')), `report ${item.n}`);
  }
  assert.match(englishHtml(taught[14]), /<span class="tb-marker">\[al-Baqara 41\]<\/span>/);
});

test('a quotation from Mujāhid leaves out the chain, the verse tags and the page marks', () => {
  assert.equal(commentOf(taught[14]), '"and believe in what I have sent down", meaning: "the Qur\'an"; "confirming that which is with you", meaning: "the Gospel."');
  for (const item of taught) assert.doesNotMatch(commentOf(item), /[{}⦗⦘]/, `report ${item.n}`);
});

test('a surah is listed under the part it begins in, and knows a part that opens inside it', () => {
  const groups = surahsByPart(mujahid);
  assert.equal(groups.length, 8);
  assert.deepEqual(groups.flatMap((group) => group.surahs), mujahid.surahs);
  const divided = mujahid.surahs.filter((surah) => partsOf(mujahid, surah).length > 1).map((surah) => surah.n);
  assert.deepEqual(divided, [4, 17, 25]);
  assert.deepEqual(partsOf(mujahid, surahOf(mujahid, 4)).map((part) => part.n), [1, 2]);
  assert.deepEqual(partsOf(book, surahOf(book, 2)), []);
  assert.deepEqual(surahsByPart(book), [{ surahs: book.surahs }]);
});
