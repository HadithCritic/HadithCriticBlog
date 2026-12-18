import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceLabel, isnadLinks } from '../hadith-citation.ts';

test('a collection with a trailing number splits into work and number', () => {
  assert.deepEqual(sourceLabel('Ṣaḥīḥ al-Bukhārī 4481'), { work: 'Ṣaḥīḥ al-Bukhārī', number: '4481' });
  assert.deepEqual(sourceLabel('Al-Ḥākim, al-Mustadrak 4878'), { work: 'Al-Ḥākim, al-Mustadrak', number: '4878' });
});

test('a comma-separated locator is found after the work', () => {
  assert.deepEqual(
    sourceLabel('Tārīkh Baghdād, 8:362, ed. Bashshār ʿAwwād Maʿrūf'),
    { work: 'Tārīkh Baghdād', number: '8:362' },
  );
  assert.deepEqual(
    sourceLabel('al-Musnad, Aḥmad b. Ḥanbal, no. 20448'),
    { work: 'al-Musnad, Aḥmad b. Ḥanbal', number: '20448' },
  );
});

test('a work that already ends in its number keeps that number, not the next one', () => {
  assert.deepEqual(sourceLabel('Musnad Aḥmad 20451, 20413; the gloss in Aḥmad 20414'), { work: 'Musnad Aḥmad', number: '20451' });
});

test('only the first of several citations is read, and notes in brackets are dropped', () => {
  assert.deepEqual(
    sourceLabel('Aḥmad b. Ḥanbal, Musnad, no. 19267; al-Nasāʾī, al-Sunan al-kubrā, no. 9001'),
    { work: 'Aḥmad b. Ḥanbal, Musnad', number: '19267' },
  );
  assert.deepEqual(sourceLabel('Sunan Ibn Mājah 64 (Abū Bakr b. Abī Shayba ← Ibn ʿUlayya)'), { work: 'Sunan Ibn Mājah', number: '64' });
});

test('bold text in a sentence-length citation becomes the label', () => {
  assert.deepEqual(
    sourceLabel('**Bayhaqī, Dalāʾil al-Nubuwwa** preserves the same expanded matn'),
    { work: 'Bayhaqī, Dalāʾil al-Nubuwwa', number: '' },
  );
});

test('a citation with no number keeps its work and leaves the number empty', () => {
  assert.deepEqual(sourceLabel('Rashad Khalifa, Quran: The Final Testament'), { work: 'Rashad Khalifa, Quran: The Final Testament', number: '' });
  assert.deepEqual(sourceLabel(undefined), { work: '', number: '' });
});

test('isnād links split on arrows and brackets; prose stays whole', () => {
  assert.deepEqual(isnadLinks('ʿAlī > Abū Nuʿaym > al-Masʿūdī'), ['ʿAlī', 'Abū Nuʿaym', 'al-Masʿūdī']);
  assert.deepEqual(isnadLinks('Ibrāhīm b. Mūsá → Hishām'), ['Ibrāhīm b. Mūsá', 'Hishām']);
  assert.deepEqual(isnadLinks('Yaḥyā narrated to us from Hishām'), ['Yaḥyā narrated to us from Hishām']);
  assert.deepEqual(isnadLinks(''), []);
});
