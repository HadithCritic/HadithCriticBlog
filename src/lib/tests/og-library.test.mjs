import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadLibrary } from '../../../scripts/og/data.mjs';

const pages = new URL('../../data/hadith/pages/', import.meta.url);

test('the social cards count every collection in the library', () => {
  const { collections, narrations } = loadLibrary();
  assert.deepEqual(collections.filter((book) => !(book.hadith_count > 0)).map((book) => book.slug), []);
  assert.equal(narrations, collections.reduce((sum, book) => sum + book.hadith_count, 0));
});

test('a single-page reader is counted by the figure its importer recorded', () => {
  const { collections } = loadLibrary();
  const single = collections.filter(({ slug }) =>
    fs.existsSync(new URL(`${slug}/reader-meta.json`, pages)) && !fs.existsSync(new URL(`${slug}/chapter-index.json`, pages)));
  assert.ok(single.length > 0);
  for (const { slug, hadith_count } of single) {
    assert.equal(hadith_count, JSON.parse(fs.readFileSync(new URL(`${slug}/reader-meta.json`, pages), 'utf8')).count, slug);
  }
});
