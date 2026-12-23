/**
 * The words the front page's Qira'at Atlas section opens on: each must still be
 * a variant of the Atlas data, with English that tells its forms apart and its
 * phrase around it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEATURED_WORDS } from '../../data/site/home-qiraat.ts';
import { englishParts, followsVerse } from '../qiraat-english.ts';

const read = (path) => JSON.parse(readFileSync(new URL(`../../data/quran/${path}`, import.meta.url), 'utf8'));
const variantsOf = (surah) => read(`qiraat/${surah}.json`);
const englishOf = (surah) => read(`qiraat-english/${surah}.json`);

test('every featured word is a variant whose forms differ in English', () => {
  for (const { surah, verse, place } of FEATURED_WORDS) {
    const word = variantsOf(surah).verses.find((entry) => entry.v === verse)?.words.find((entry) => entry.at[0] === place);
    assert.ok(word, `${surah}:${verse} has a variant at word ${place}`);
    const { en } = englishOf(surah).words[`${verse}:${place}`];
    const says = word.readings.map((_, form) => englishParts(en, form).map((part) => part.text).join(''));
    assert.equal(new Set(says).size, word.readings.length, `${surah}:${verse}`);
  }
});

test('every phrase holds its word and stays inside the verse', () => {
  for (const { surah, verse, place, phrase } of FEATURED_WORDS) {
    const { text } = variantsOf(surah).verses.find((entry) => entry.v === verse);
    assert.ok(phrase[0] >= 1 && phrase[0] <= place && phrase[1] >= place && phrase[1] <= text.split(' ').length, `${surah}:${verse}`);
  }
});

test('the translation of each phrase is the site\'s own', () => {
  const verses = JSON.parse(readFileSync(new URL('../../data/quran/quran-verses.json', import.meta.url), 'utf8'));
  for (const { surah, verse, english } of FEATURED_WORDS) {
    assert.ok(followsVerse(english, 0, verses[`${surah}:${verse}`].en), `${surah}:${verse}: ${english}`);
  }
});

test('the page has room for five words, each from another verse', () => {
  assert.equal(FEATURED_WORDS.length, 5);
  assert.equal(new Set(FEATURED_WORDS.map(({ surah, verse }) => `${surah}:${verse}`)).size, 5);
});
