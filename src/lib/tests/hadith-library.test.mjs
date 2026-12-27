/**
 * The published hadith texts: the list, the imported files and the addresses
 * their pages are given.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { loadLibrary } from '../../../scripts/og/data.mjs';
import { REGION_PLACES } from '../../data/hadith/compiler-regions.ts';
import { pieces, prepareText } from '../hadith-text.ts';
import { centuryHeading, centuryOf } from '../hijri.ts';
import { HADITH_CARDS } from '../og-cards.ts';

const data = (path) => JSON.parse(readFileSync(new URL(`../../data/hadith/${path}`, import.meta.url), 'utf8'));
const { categories, texts } = data('library.json');
const sizes = data('texts-index.json');
const files = new Map(texts.map(({ slug }) => [slug, data(`texts/${slug}.json`)]));

test('every text listed is imported, and nothing else is', () => {
  const slugs = texts.map((text) => text.slug).sort();
  assert.equal(new Set(slugs).size, slugs.length);
  assert.deepEqual(readdirSync(new URL('../../data/hadith/texts/', import.meta.url)).sort(), slugs.map((slug) => `${slug}.json`).sort());
  assert.deepEqual(Object.keys(sizes).sort(), slugs);
});

test('every text has a category, a region on the map and a social card', () => {
  const ids = new Set(categories.map((category) => category.id));
  for (const text of texts) {
    assert.ok(ids.has(text.category), `${text.slug}: ${text.category}`);
    assert.ok(text.region in REGION_PLACES, `${text.slug}: ${text.region}`);
    assert.ok(Number.isInteger(text.died), `${text.slug} has no death date`);
    assert.ok(HADITH_CARDS.has(text.slug), `${text.slug} has no card; run npm run build:og`);
  }
});

test('the recorded sizes are those of the files', () => {
  for (const [slug, file] of files) {
    const records = file.sections.flatMap((section) => section.records);
    assert.equal(sizes[slug].reports, records.filter((record) => record.kind === 'report').length, slug);
    assert.ok(sizes[slug].reports + sizes[slug].pages > 0, `${slug} is empty`);
  }
});

test('every passage is in both languages, and names its edition', () => {
  for (const [slug, file] of files) {
    assert.ok(file.edition.en && file.edition.ar && file.edition.url.startsWith('https://'), slug);
    for (const record of file.sections.flatMap((section) => section.records)) {
      assert.ok(record.parts.length > 0 && record.parts.some(part => part.ar) && record.parts.some(part => part.en) && record.parts.every(part => record.independentSegments ? part.ar || part.en : part.ar && part.en), `${slug} ${record.id}`);
    }
  }
});

test('no two records of a text share an address, and none has an unsafe one', () => {
  for (const [slug, file] of files) {
    const anchors = prepareText(file).sections.flatMap((section) => section.records.map((record) => record.anchor));
    assert.equal(new Set(anchors).size, anchors.length, slug);
    assert.deepEqual(anchors.filter((anchor) => !/^[a-z][\w-]*$/i.test(anchor)), [], slug);
  }
});

test('nothing of the reviewers’ own computer or logs is published', () => {
  for (const [slug, file] of files) assert.doesNotMatch(JSON.stringify(file), /[A-Z]:\\\\|\/Users\/|review_notes|\.csv\b/, slug);
});

test('numbers are labeled as the edition gives them', () => {
  const record = (n, kind = 'report') => ({ id: `x${n}`, n, kind, parts: [] });
  const [section] = prepareText({ slug: 'x', edition: {}, sections: [{ n: 1, records: [record('7'), record('7', 'continued'), record('7 (ز)'), record('12A'), { id: 'a-1', kind: 'report', parts: [] }] }] }).sections;
  assert.deepEqual(section.records.map(({ label, anchor }) => [label, anchor]), [
    ['7', 'n7'], ['7, cont.', 'n7-2'], ['7, added', 'n7-added'], ['12A', 'n12a'], [null, 'r-a-1'],
  ]);
});

test('page breaks are cut out of a passage in either language', () => {
  assert.deepEqual(pieces('one [p. 30] two'), [{ text: 'one ' }, { page: '30' }, { text: ' two' }]);
  assert.deepEqual(pieces('قال ⦗ص: 31⦘ نعم'), [{ text: 'قال ' }, { page: '31' }, { text: ' نعم' }]);
  assert.deepEqual(pieces('a [prayer] b'), [{ text: 'a [prayer] b' }]);
});

test('the social cards count the same reports as the library', () => {
  const library = loadLibrary();
  assert.equal(library.texts.length, texts.length);
  assert.equal(library.reports, Object.values(sizes).reduce((sum, size) => sum + size.reports, 0));
});

test('a death year falls in its Hijri century', () => {
  assert.deepEqual([110, 200, 201].map(centuryOf), [2, 2, 3]);
  assert.deepEqual(centuryHeading(3), { name: '3rd century AH', range: '201-300' });
});

test('Bukhari source-ordered chains, exegesis and corroboration survive import', () => {
  const records = files.get('sahih-al-bukhari').sections.flatMap(s => s.records);
  const parts = id => records.find(r => r.id === id).parts.map(p => p.type);
  assert.deepEqual(parts('020-hadith-00140'), ['isnad','matn']); // #4617
  assert.deepEqual(parts('020-hadith-00143'), ['isnad','matn','isnad','matn']); // #4620
  assert.deepEqual(parts('020-hadith-00146'), ['isnad','remark','isnad','matn','remark','isnad','matn','isnad']); // #4623
  assert.deepEqual(parts('020-hadith-00147'), ['isnad','matn']); // #4624
});

test('corpus reader preserves repaired and independently reviewed transmission routes', () => {
  const record = (slug,id) => files.get(slug).sections.flatMap(s=>s.records).find(r=>r.id===id);
  const chainCount = (r,lang) => r.parts.filter(p=>p.type==='isnad'&&p[lang]).length;
  for (const [slug,id,count] of [
    ['sahih-muslim','044-00065',1], ['sahih-muslim','049-00042',1],
    ['sunan-ibn-majah','ibn-majah-1192',1], ['sunan-ibn-majah','ibn-majah-2770',1],
    ['sunan-ibn-majah','ibn-majah-735',2], ['sunan-ibn-majah','ibn-majah-2198',3],
    ['sunan-ibn-majah','ibn-majah-2332',2], ['sunan-ibn-majah','ibn-majah-3458',2],
    ['musnad-al-sarraj','SAR-0742',2], ['sunan-al-nasai','nasai-454',2],
  ]) {
    const r=record(slug,id);
    assert.ok(r, id);
    assert.equal(chainCount(r,'ar'),count,id);
    assert.equal(chainCount(r,'en'),count,id);
  }
  const repaired=record('sunan-ibn-majah','ibn-majah-1192');
  assert.ok(repaired.parts.map(p=>p.en).join(' ').length<1000);
  assert.match(record('sunan-ibn-majah','ibn-majah-2770').parts.find(p=>p.type==='isnad').en,/narrated to us/);
});
