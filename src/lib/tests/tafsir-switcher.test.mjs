/**
 * The verse switcher builds reader URLs only from its own list of
 * commentaries. A commentary added to src/data/tafsir/pages without joining
 * that list would get a switcher that does nothing, so the two must match.
 * A commentary with a file in src/data/tafsir/commentaries is read as a book,
 * without the switcher.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TAFSIR_WORKS } from '../tafsir-switcher.ts';

test('the switcher knows every commentary that is read verse by verse', () => {
  const books = fs.readdirSync('src/data/tafsir/commentaries').map((file) => file.replace(/\.json$/, ''));
  const folders = fs
    .readdirSync('src/data/tafsir/pages', { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !books.includes(name))
    .sort();
  assert.deepEqual([...TAFSIR_WORKS].sort(), folders);
});
