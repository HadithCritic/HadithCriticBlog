/**
 * al-Kashshāf is read from the reviewed master, which
 * scripts/tafsir/build-tafsir-kashshaf.mjs divides into surahs, passages and
 * notes. These tests hold the files to the book: all of the Qur'an in order,
 * both languages everywhere, every verse found on the page that explains it,
 * every note reachable, his text running on across the printed pages, and
 * marking up that never changes it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadPreface, loadSurahText, noteHtml, noteId, noteNumbers, paragraphHtml, plainEnglish, versesHtml } from '../kashshaf.ts';
import { htmlText } from '../html-text.mjs';

const index = JSON.parse(readFileSync('src/data/tafsir/zamakhshari/index.json', 'utf8'));
const quran = JSON.parse(readFileSync('src/data/quran/quran-verses.json', 'utf8'));
const surahs = index.surahs.map((entry) => ({ entry, text: loadSurahText(entry.n) }));
const letters = (text) => text.replace(/[^\p{L}\p{M}]/gu, '');

test('all 114 surahs are there in order, and the index counts what the files hold', () => {
  assert.deepEqual(index.surahs.map((entry) => entry.n), Array.from({ length: 114 }, (_, i) => i + 1));
  for (const { entry, text } of surahs) {
    assert.deepEqual(entry.spans, text.passages.map((passage) => [passage.from, passage.to]), `surah ${entry.n}`);
    assert.equal(entry.asks.length, text.passages.length, `surah ${entry.n}`);
    assert.equal(entry.notes, text.passages.reduce((sum, passage) => sum + (passage.notes?.length ?? 0), text.loose?.length ?? 0), `surah ${entry.n}`);
  }
});

test('printed pages never run backward', () => {
  let before = [0, 0];
  for (const { entry, text } of surahs) {
    assert.ok(entry.pEnd >= entry.p, `surah ${entry.n}: pp. ${entry.p}-${entry.pEnd}`);
    for (const passage of text.passages) {
      const at = [passage.v, passage.p];
      assert.ok(at[0] > before[0] || (at[0] === before[0] && at[1] >= before[1]), `${entry.n}:${passage.from}`);
      before = [passage.v, passage.pEnd ?? passage.p];
    }
  }
});

test('the edition’s headings cover every verse of the Qur’an but two', () => {
  const missing = Object.keys(quran).filter((ref) => {
    const [surah, verse] = ref.split(':').map(Number);
    /* Verse 0 is the basmala. */
    return verse > 0 && !index.surahs[surah - 1].spans.some(([from, to]) => from <= verse && to >= verse);
  });
  assert.deepEqual(missing, ['54:8', '80:42']);
});

test('the pages of a surah hold each passage once and open on different verses', () => {
  for (const { n, pages, spans } of index.surahs) {
    assert.equal(pages[0][0], 0);
    assert.equal(pages.at(-1)[1], spans.length, `surah ${n}`);
    pages.slice(1).forEach(([first], i) => assert.equal(first, pages[i][1], `surah ${n}`));
    const starts = pages.map(([first]) => spans[first][0]);
    assert.equal(new Set(starts).size, starts.length, `surah ${n}`);
  }
});

test('no passage, paragraph or note is empty, in either language', () => {
  for (const { entry, text } of surahs) {
    for (const passage of text.passages) {
      assert.ok(passage.verses || passage.t.length, `${entry.n}:${passage.from}`);
      for (const [ar, en] of passage.t) assert.ok(ar && en, `${entry.n}:${passage.from}`);
      for (const note of passage.notes ?? []) assert.ok(note.ar && note.en, `${entry.n} ${noteId(note)}`);
    }
  }
});

test('his text is divided where he turns, never inside a sentence', () => {
  const passage = surahs[1].text.passages.find(({ from }) => from === 47);
  /* The 1987 edition turns from p. 136 to p. 137 inside this answer. */
  assert.ok(passage.t.some(([ar, en]) => ar.includes('أخلت به من فعل أو ترك، ثم نفى') && en.includes('neglected of action or omission, then negated')));

  const breaks = surahs.flatMap(({ entry, text }) => [text.opening, ...text.passages].flatMap(({ t, from = 0 }) => t.slice(0, -1).map((pair, i) => ({ at: `${entry.n}:${from}`, pair, next: t[i + 1] }))));
  const asks = (ar) => /^ف[إا]ن قلت/.test(ar);
  /* A question can follow a stop the edition left out; anything else follows the end of a sentence. */
  const inside = breaks.filter(({ pair, next }) => !asks(next[0]) && !/[.?!](?:[’”"')\]»]|\s*\[[\d-]+\]|\s*«\d+»)*$/.test(pair[1]));
  assert.ok(breaks.length > 4000);
  assert.deepEqual(inside.map(({ at, pair }) => `${at} ${pair[1].slice(-40)}`), []);
});

test('a phrase beside a paragraph is in the verse, and the paragraph opens on it', () => {
  const words = (text) => text.replace(/\([\d\s]+\)|[^\u0621-\u0652\u0670\s]/g, ' ').split(/\s+/).filter(Boolean).join(' ');
  let found = 0;
  for (const { entry, text } of surahs) for (const passage of text.passages) for (const [ar, , phrase] of passage.t) {
    if (!phrase) continue;
    found += 1;
    assert.ok(words(ar).startsWith(phrase) && words(passage.verses.ar).includes(phrase), `${entry.n}:${passage.from} ${phrase}`);
  }
  assert.ok(found > 1000);
});

test('a note is known by its printed page and number, once in a surah', () => {
  for (const { entry, text } of surahs) {
    const ids = [...text.passages.flatMap((passage) => passage.notes ?? []), ...(text.loose ?? [])].map(noteId);
    assert.equal(new Set(ids).size, ids.length, `surah ${entry.n}`);
  }
});

test('marking up a passage or a note keeps every letter of it', () => {
  for (const { entry, text } of surahs) {
    for (const passage of text.passages) {
      const numbers = noteNumbers(passage.notes ?? []);
      for (const paragraph of passage.t) {
        const html = paragraphHtml(paragraph, numbers);
        assert.equal(letters(htmlText(html.ar)), letters(paragraph[0]), `${entry.n}:${passage.from} Arabic`);
        assert.equal(letters(htmlText(html.en)), letters(paragraph[1]), `${entry.n}:${passage.from} English`);
      }
      for (const pair of [...(passage.notes ?? []).map((note) => [note, noteHtml(note)]), ...(passage.verses ? [[passage.verses, versesHtml(passage.verses)]] : [])]) {
        for (const side of ['ar', 'en']) assert.equal(letters(htmlText(pair[1][side])), letters(pair[0][side]), `${entry.n}:${passage.from}`);
      }
    }
  }
});

test('notes are counted through a passage, and a mark without a note is not shown', () => {
  const note = (p, n) => ({ n, p, by: 'marzuqi', ar: 'قوله', en: 'His words' });
  const html = paragraphHtml(['خير «125-1» وشر «126-1» ومال «2»', 'good [125-1] and evil [126-1] and wealth «2»'], noteNumbers([note(125, 1), note(126, 1)]));
  assert.match(html.en, /^good<a class="tk-ref" href="#n125-1"[^>]*>1<\/a>/);
  assert.match(html.en, /<a class="tk-ref" href="#n126-1"[^>]*>2<\/a> and wealth$/);
  assert.match(html.ar, /href="#n126-1"[^>]*>٢</);
});

test('a quotation of him elsewhere has no note numbers or marks', () => {
  assert.equal(plainEnglish('the {Book} [125-1], *kitāb* «2»'), 'the Book, kitāb');
});

test('the preface is whole in both languages', () => {
  const { t, notes } = loadPreface();
  assert.equal(t.length, 6);
  assert.ok(t.every(([ar, en]) => ar && en));
  assert.ok(t[1][0].startsWith('والصلاة') && t[1][1].startsWith('Blessings'));
  assert.ok(t[5][0].startsWith('فلما صمم العزم') && t[5][1].startsWith('When my determination'));
  assert.equal(notes.length, 9);
  assert.ok(notes.every((note) => note.ar && note.en));
});
