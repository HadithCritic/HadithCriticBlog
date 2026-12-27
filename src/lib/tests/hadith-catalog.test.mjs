import assert from 'node:assert/strict';
import test from 'node:test';
import { centuryOf, fold, formOf, groupTexts, matches, readState, writeState } from '../hadith-catalog.ts';

const text = (over) => ({ slug: 'x', kind: 'general-collections', region: 'kufa', died: 150, form: 'musnad', search: '', ...over });
const all = [
  text({ slug: 'late', died: 303, region: 'nishapur', form: 'sunan' }),
  text({ slug: 'early', died: 129, region: 'egypt', kind: 'hadith-notebooks', form: '' }),
  text({ slug: 'middle', died: 200 }),
];
const slugs = (groups) => groups.map((group) => [group.id, group.items.map((item) => item.slug)]);

test('a century runs from year 01 to year 00', () => {
  assert.deepEqual([101, 200, 201, 303].map(centuryOf), [2, 2, 3, 4]);
});

test('only general collections have a collection type', () => {
  assert.equal(formOf('musnad-al-humaydi', 'general-collections'), 'musnad');
  assert.equal(formOf('jami-al-tirmidhi', 'general-collections'), 'sunan');
  assert.equal(formOf('al-jami-ibn-wahb', 'general-collections'), 'jami');
  assert.equal(formOf('birr-al-walidayn', 'short-treatises'), '');
});

test('search ignores diacritics and hamza marks', () => {
  assert.equal(fold('Faḍāʾil al-Qurʾān'), 'fadail al-quran');
  assert.ok(matches(text({ search: fold('Ṣaḥīḥ al-Bukhārī') }), { ...readState(''), q: 'sahih' }));
});

test('filters join with "or" inside one and "and" between them', () => {
  const state = readState('region=egypt,kufa&century=2');
  assert.deepEqual(all.filter((item) => matches(item, state)).map((item) => item.slug), ['early', 'middle']);
});

test('grouping follows the arrangement and the order', () => {
  assert.deepEqual(slugs(groupTexts(all, 'date', 'earliest')), [['century-2', ['early', 'middle']], ['century-4', ['late']]]);
  assert.deepEqual(slugs(groupTexts(all, 'date', 'latest')), [['century-4', ['late']], ['century-2', ['middle', 'early']]]);
  assert.deepEqual(slugs(groupTexts(all, 'region', 'earliest')).map(([id]) => id), ['area-egypt', 'area-iraq', 'area-khorasan']);
  assert.deepEqual(slugs(groupTexts(all, 'kind', 'earliest')).map(([id]) => id), ['general-collections', 'hadith-notebooks']);
});

test('the view is read from and written to the address', () => {
  assert.equal(writeState(readState('')), '');
  const query = 'arrange=region&order=latest&kind=hadith-notebooks&q=kufa';
  assert.equal(writeState(readState(query)), query);
  assert.equal(readState('arrange=nonsense').arrange, 'kind');
});
