/**
 * The words the front page's Qira'at Atlas section opens on: each must still be
 * a variant of the Atlas data, with a gloss for every form and its phrase
 * around it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEATURED_WORDS } from '../../data/site/home-qiraat.ts';

const variantsOf = (surah) => JSON.parse(readFileSync(new URL(`../../data/quran/qiraat/${surah}.json`, import.meta.url), 'utf8'));

test('every featured word is a variant with a gloss for each of its forms', () => {
  for (const { surah, verse, place, says } of FEATURED_WORDS) {
    const word = variantsOf(surah).verses.find((entry) => entry.v === verse)?.words.find((entry) => entry.at[0] === place);
    assert.ok(word, `${surah}:${verse} has a variant at word ${place}`);
    assert.deepEqual(Object.keys(says).sort(), word.readings.map((reading) => reading.latin).sort(), `${surah}:${verse}`);
  }
});

test('every phrase holds its word and stays inside the verse', () => {
  for (const { surah, verse, place, phrase } of FEATURED_WORDS) {
    const { text } = variantsOf(surah).verses.find((entry) => entry.v === verse);
    assert.ok(phrase[0] >= 1 && phrase[0] <= place && phrase[1] >= place && phrase[1] <= text.split(' ').length, `${surah}:${verse}`);
  }
});

test('the page has room for five words, each from another verse', () => {
  assert.equal(FEATURED_WORDS.length, 5);
  assert.equal(new Set(FEATURED_WORDS.map(({ surah, verse }) => `${surah}:${verse}`)).size, 5);
});
