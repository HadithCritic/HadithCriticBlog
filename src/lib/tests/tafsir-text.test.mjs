/* al-Ṭabarī as the reader gets him, and the addresses of the readers. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { arabicNotes, arabicPassages, ayahText, englishOpening, englishVerse, loadArabic, noteIds, plainText } from '../tafsir-text.ts';
import { asWork, coverageNote, foldSearch, parseReference, readerHref, TAFSIR_WORKS, wholeNumber } from '../tafsir-address.ts';

test('an ayah has its passages, and the notes they mark', () => {
  const surah = loadArabic(2);
  const passages = arabicPassages(surah, 255);
  assert.ok(passages.length > 0);
  assert.ok(passages.some(({ segments }) => segments.some((segment) => segment.t === 'g')), 'reports');
  const marked = new Set(passages.flatMap((passage) => noteIds(passage.segments)));
  assert.deepEqual(new Set(arabicNotes(surah, passages).map((note) => note.id)), marked);
});

test('only two ayahs have no passage of their own', () => {
  assert.equal(arabicPassages(loadArabic(31), 4).length, 0);
  assert.equal(arabicPassages(loadArabic(79), 24).length, 0);
  assert.ok(arabicPassages(loadArabic(79), 25).length > 0);
});

test('an ayah the site’s Qur’an text leaves out stands as the edition quotes it', () => {
  assert.equal(ayahText(2, 255).fromEdition, false);
  for (const ayah of [128, 129]) {
    const text = ayahText(9, ayah);
    assert.equal(text.fromEdition, true);
    assert.match(text.ar, /^[^\d۝٠-٩]+$/);
  }
});

test('al-Fātiḥa in English comes from its hand-edited pages', () => {
  const { passages, notes } = englishVerse(null, 1, true);
  assert.equal(passages.length, 9);
  assert.equal(notes.length, 100);
});

test('nothing of the pages the English was taken from is left in it', () => {
  const names = JSON.parse(fs.readFileSync('src/data/quran/quran-sura-names.json', 'utf8'));
  const markup = /<|>|&(?:[a-z]+|#\d+);|\*|\$\.|[\u202a-\u202e\ue000-\uf8ff\ufffd{}]/i;
  for (const { n, verses } of names) {
    const surah = n === 1 ? null : JSON.parse(fs.readFileSync(`src/data/tafsir/tabari/surahs/${String(n).padStart(3, '0')}.json`, 'utf8'));
    const all = [englishOpening(surah), ...Array.from({ length: verses }, (_, i) => englishVerse(surah, i + 1, n === 1))];
    const strings = [];
    JSON.stringify(all, (_, value) => { if (typeof value === 'string') strings.push(value); return value; });
    const dirty = strings.find((text) => markup.test(text));
    assert.equal(dirty ?? '', '', `surah ${n}`);
  }
});

test('an ayah whose English cannot be read has none, and keeps its Arabic', () => {
  const surah = JSON.parse(fs.readFileSync('src/data/tafsir/tabari/surahs/050.json', 'utf8'));
  for (let verse = 34; verse <= 39; verse++) {
    assert.equal(englishVerse(surah, verse, false).passages.length, 0, `50:${verse}`);
    assert.ok(arabicPassages(loadArabic(50), verse).length > 0, `50:${verse}`);
  }
  assert.ok(englishVerse(surah, 33, false).passages.length > 0);
});

test('words are read without the marks of notes', () => {
  assert.equal(plainText(['a ', ['q', 'b'], ['n', 3], ' c']), 'a b c');
});

test('addresses are built only from known commentaries and numbers', () => {
  assert.equal(readerHref('tabari', 2, 255), '/projects/tafsir/tabari/2/255/');
  assert.equal(readerHref('zamakhshari', 2, 255), '/projects/tafsir/zamakhshari/2/#v255');
  assert.equal(readerHref('tabari', 2, null), '/projects/tafsir/tabari/2/');
  assert.equal(asWork('constructor'), null);
  assert.equal(wholeNumber('2x'), null);
  assert.deepEqual(parseReference('2:255'), { surah: 2, verse: 255 });
  assert.equal(parseReference('mercy'), null);
  assert.equal(foldSearch('al-Ṭūr'), foldSearch('AL-tur'));
});

test('the note under the coverage strips names the commentaries that have the surah', () => {
  assert.equal(coverageNote('al-Baqara', 286, ['A', 'B', 'C'], 3), 'al-Baqara, 286 ayahs: every commentary covers it.');
  assert.equal(coverageNote('al-Fātiḥa', 7, ['A', 'B', 'C'], 4), 'al-Fātiḥa, 7 ayahs: covered by A, B and C.');
  assert.equal(coverageNote('an-Nās', 6, ['A', 'B'], 4), 'an-Nās, 6 ayahs: covered by A and B.');
  assert.equal(coverageNote('an-Nās', 6, ['A'], 4), 'an-Nās, 6 ayahs: covered by A.');
  assert.equal(coverageNote('an-Nās', 6, [], 4), 'an-Nās, 6 ayahs: no commentary covers it.');
});

test('the readers know every commentary that has data', () => {
  const books = fs.readdirSync('src/data/tafsir/commentaries').map((file) => file.replace(/\.json$/, ''));
  assert.deepEqual([...TAFSIR_WORKS].sort(), [...books, 'tabari', 'zamakhshari'].sort());
});
