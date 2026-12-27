import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { articleFiles } from '../../../scripts/blog/lib/article-files.mjs';
import { articleTitle } from '../article-title.ts';

test('a title splits at its colon, question or dash', () => {
  assert.deepEqual(articleTitle('The Zubayrid Mahdi: How a defeat became a template'),
    { headline: 'The Zubayrid Mahdi', joint: ': ', subtitle: 'How a defeat became a template', length: 'short' });
  assert.equal(articleTitle('Is the Prophet a Common Link? Examining a Method').headline, 'Is the Prophet a Common Link?');
  assert.equal(articleTitle('The Abbasid Mahdi - The Black Banners').subtitle, 'The Black Banners');
});

test('a part too short for its own line keeps the title whole', () => {
  for (const title of ['Hadith: The Prophet Was Bewitched', 'The Traditional Distortion of 4:3 - Polygamy', 'Quran 22:15: Suicide or Salvation?']) {
    assert.equal(articleTitle(title).subtitle, undefined, title);
  }
});

test('no study loses a word of its title', () => {
  for (const { id, file } of articleFiles()) {
    const { title } = parse(readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
    const { headline, joint, subtitle = '' } = articleTitle(title);
    assert.equal(`${headline}${joint}${subtitle}`, title, id);
  }
});
