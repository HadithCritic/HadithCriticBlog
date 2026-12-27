import assert from 'node:assert/strict';
import test from 'node:test';
import { incipit, isWhole, namedAuthority, reportCells, sectionVerses, verseRuns } from '../tafsir-cards.ts';
import { sectionsOf } from '../tafsir-book-sections.ts';
import { loadTafsirBook, surahOf, versesOf } from '../tafsir-book.ts';
import { markVerses, phraseIn, repeatedIn, verseWords } from '../tafsir-verse.ts';

const V2_14 = 'وَإِذَا لَقُوا۟ ٱلَّذِينَ ءَامَنُوا۟ قَالُوٓا۟ ءَامَنَّا وَإِذَا خَلَوْا۟ إِلَىٰ شَيَٰطِينِهِمْ قَالُوٓا۟ إِنَّا مَعَكُمْ إِنَّمَا نَحْنُ مُسْتَهْزِءُونَ';
const V13_18 = 'فَصَبْرٌ جَمِيلٌ وَٱللَّهُ ٱلْمُسْتَعَانُ';

test('a phrase is found in its verse however the two spell it', () => {
  const words = verseWords(V2_14);
  const run = phraseIn(words, 'وَإِذَا خَلَوْا إِلَى شَيَاطِينِهِمْ');
  assert.equal(words.slice(run.from, run.to + 1).join(' '), 'وَإِذَا خَلَوْا۟ إِلَىٰ شَيَٰطِينِهِمْ');
  assert.ok(phraseIn(verseWords('يُولِجُ ٱلَّيْلَ فِى ٱلنَّهَارِ'), 'اللَّيْلَ'));
  assert.equal(phraseIn(words, 'فَصَبْرٌ جَمِيلٌ'), null);
});

test('words a report repeats are found, and a single shared word is not taken for a quotation', () => {
  const words = verseWords(V13_18);
  assert.deepEqual(repeatedIn(words, 'سفيان عن رجل عن مجاهد في قوله فصبر جميل قال في غير جزع'), [{ from: 0, to: 1 }]);
  assert.deepEqual(repeatedIn(words, 'سفيان عن مجاهد قال هو جميل'), []);
});

test('marking a verse keeps every word of it in order', () => {
  const [pieces] = markVerses([V2_14], (words) => [phraseIn(words, 'خَلَوْا إِلَى شَيَاطِينِهِمْ')]);
  assert.equal(pieces.map((piece) => piece.text).join(' '), V2_14);
  assert.equal(pieces.filter((piece) => piece.mark === 0).length, 1);
});

test('nearly every phrase Mujāhid cites is found in the verse at the head of its card', () => {
  const groups = loadTafsirBook('mujahid').surahs.flatMap(sectionsOf).flatMap((section) => {
    const verses = sectionVerses(section);
    return section.groups.map((group, index) => ({ cites: Boolean(group.lemma) && verses.length > 0, marked: verses.some(({ ar }) => ar.some((piece) => piece.mark === index)) }));
  }).filter((group) => group.cites);
  const marked = groups.filter((group) => group.marked).length;
  assert.ok(marked / groups.length > 0.97, `${marked} of ${groups.length}`);
});

test('cards of al-Thawrī keep every report in the order of the manuscript', () => {
  for (const surah of loadTafsirBook('thawri').surahs) {
    assert.deepEqual(verseRuns(surah.reports).flatMap((run) => run.reports.map((report) => report.n)), surah.reports.map((report) => report.n));
  }
});

test('an authority is named only where the chain ends in a name', () => {
  const report = (en) => ({ n: 1, at: 1, page: 1, verses: [], ar: 'سفيان عن رجل', en });
  assert.equal(namedAuthority(report("Sufyan, from Mansur, from Sa'id ibn Jubayr: he said so")), "Sa'id ibn Jubayr");
  assert.equal(namedAuthority(report('Sufyan, from his father: he said so')), null);
});

test('the map has a cell for each verse, linked where it is explained', () => {
  const book = loadTafsirBook('mujahid');
  const entries = versesOf(book, 2);
  const cells = reportCells(286, entries, (report) => !report.by);
  assert.equal(cells.length, 286);
  assert.equal(cells.filter((cell) => cell.href).length, entries.length);
  assert.ok(surahOf(book, 2).reports.length > 0);
});

test('a long phrase is cut to its first words and a short one is left alone', () => {
  assert.equal(incipit('one two three'), 'one two three');
  assert.equal(incipit('a b c d e f g h i j'), 'a b c d e f g …');
  assert.equal(isWhole([], 0), false);
});
