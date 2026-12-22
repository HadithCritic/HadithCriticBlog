/**
 * The shelf on /resources draws each entry as thick as it is long, so a
 * missing or broken length would draw a false picture. These checks hold the
 * catalog to what the page says about it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { minutesOf, shelfEntry, shelfGroups, spineThickness, totalLength } from '../resource-shelf.ts';
import { RESOURCE_CATEGORIES } from '../../data/site/resources.ts';

const groups = shelfGroups({ studies: 89, videos: 48 });
const entries = groups.flatMap((group) => group.entries);

test('running times are rounded to whole minutes, and anything else is refused', () => {
  assert.equal(minutesOf('44:25'), 44);
  assert.equal(minutesOf('17:43'), 18);
  assert.equal(minutesOf('1:32:46'), 93);
  assert.throws(() => minutesOf('about an hour'), /running time/);
  assert.throws(() => minutesOf('44'), /running time/);
});

test('every entry stands on the shelf once, with an id of its own', () => {
  assert.equal(entries.length, RESOURCE_CATEGORIES.reduce((total, category) => total + category.items.length, 0));
  assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
  for (const group of groups) assert.ok(group.entries.every((entry) => entry.tag === group.kind), `${group.id} mixes kinds`);
});

test('books, GitBooks, films and channels all have a length, and the longest of each is the thickest', () => {
  for (const group of groups.filter(({ kind }) => ['PDF', 'GitBook', 'Video', 'Channel'].includes(kind))) {
    for (const entry of group.entries) assert.ok(entry.length > 0, `${entry.title} has no length`);
    const byLength = [...group.entries].sort((a, b) => a.length - b.length);
    const thickness = byLength.map(spineThickness);
    assert.deepEqual(thickness, [...thickness].sort((a, b) => a - b));
    assert.equal(thickness.at(-1), 2.5);
  }
});

test('this site\u2019s own entries take their lengths from the site', () => {
  assert.equal(entries.find((entry) => entry.href === '/youtube/').measure, '48 videos');
  assert.equal(entries.find((entry) => entry.href === '/blogs/').measure, '89 posts');
});

test('totals add up one kind or several, and a missing title is refused', () => {
  const pages = totalLength(groups, ['PDF']);
  assert.equal(pages, 560 + 252 + 280 + 92);
  assert.ok(totalLength(groups, ['PDF', 'GitBook']) > pages);
  assert.equal(shelfEntry(groups, 'Quran Initial Count').tag, 'GitBook');
  assert.throws(() => shelfEntry(groups, 'No such book'), /No such book/);
});

test('each book has its printed cover on disk', () => {
  for (const { cover } of groups.find((group) => group.kind === 'PDF').entries) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../../public${cover}`, import.meta.url))), cover);
  }
});
