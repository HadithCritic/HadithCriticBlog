/** How a longer hadith text is divided into pages. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { isGrouped, pagesOf, shortTitle, chapterHeading, chapterNavigationTitle } from '../hadith-pages.ts';
import { prepareText } from '../hadith-text.ts';
import { readFileSync } from 'node:fs';

/** A section of so many Arabic words, holding one report. */
const section = (n, words, more = {}) => ({
  n,
  title: `Chapter ${n}`,
  titleAr: `باب ${n}`,
  named: true,
  part: null,
  opensPart: false,
  reports: 1,
  records: [{ kind: 'report', label: String(n), parts: [{ type: 'matn', ar: Array(words).fill('كلمة').join(' '), en: 'word' }] }],
  ...more,
});
const book = (en) => ({ en, ar: `كتاب ${en}` });
const placesOf = (page) => page.chapters.map(({ place }) => place);

test('a text whose chapters are of some length gives each a page', () => {
  const sections = [section(1, 500), section(2, 900)];
  assert.equal(isGrouped(sections), false);
  const pages = pagesOf(sections);
  assert.deepEqual(pages.map(({ n, title, numbers }) => [n, title, numbers]), [[1, 'Chapter 1', 'no. 1'], [2, 'Chapter 2', 'no. 2']]);
});

test('a text of short chapters is read a book to a page, each numbering its own chapters', () => {
  const sections = [1, 2, 3, 4].map((n) => section(n, 20, { part: book(n < 3 ? 'Purity' : 'Prayer') }));
  const pages = pagesOf(sections);
  assert.equal(isGrouped(sections), true);
  assert.deepEqual(pages.map(({ title, run, opensBook, reports, numbers }) => ({ title, run, opensBook, reports, numbers })), [
    { title: 'Purity', run: null, opensBook: true, reports: 2, numbers: 'nos. 1 to 2' },
    { title: 'Prayer', run: null, opensBook: true, reports: 2, numbers: 'nos. 3 to 4' },
  ]);
  assert.deepEqual(pages.map(placesOf), [[1, 2], [1, 2]]);
});

test('a long book is cut between chapters, never within one', () => {
  const sections = Array.from({ length: 120 }, (_, i) => section(i + 1, 300, { part: book('Prayer') }));
  const pages = pagesOf(sections);
  assert.deepEqual(pages.map(({ title, run, opensBook }) => [title, run, opensBook]), [
    ['Prayer', 'Chapters 1 to 40', true], ['Prayer', 'Chapters 41 to 80', false], ['Prayer', 'Chapters 81 to 120', false],
  ]);
  assert.deepEqual(pages.flatMap(({ chapters }) => chapters.map((chapter) => chapter.section.n)), sections.map(({ n }) => n));
});

test('an opening with no heading goes with the book it stands before', () => {
  const opening = section(1, 10, { title: null, titleAr: null, named: false });
  const pages = pagesOf([opening, section(2, 20, { part: book('Purity') }), section(3, 20, { part: book('Purity') })]);
  assert.deepEqual(pages.map(({ title }) => title), ['Purity']);
  assert.deepEqual(placesOf(pages[0]), [null, 1, 2]);
});

test('a page of only the reports before the first chapter is called the opening', () => {
  const opening = section(1, 15_000, { title: 'Musnad of Abū Hurayra', named: false });
  const divided = section(2, 15_000, { part: book('Musnad of Abū Hurayra') });
  const others = Array.from({ length: 100 }, (_, i) => section(i + 3, 10, { part: book('Musnad of Anas') }));
  assert.deepEqual(pagesOf([opening, divided, ...others]).map(({ run }) => run), ['Opening', 'Chapter 1', null]);
});

test('in a text of very many books, neighboring short ones share a page', () => {
  const whole = (n, words) => section(n, words, { title: `Musnad of ${n}, may God be pleased with him`, named: false });
  const divided = [section(1, 20, { part: book('Musnad of Anas') }), section(2, 20, { part: book('Musnad of Anas') })];
  const sections = [...divided, whole(3, 2000), ...Array.from({ length: 105 }, (_, i) => whole(i + 4, 100))];
  const pages = pagesOf(sections);
  assert.deepEqual(pages.map(({ title, reports }) => [title, reports]), [
    ['Musnad of Anas', 2], ['Musnad of 3, may God be pleased with him', 1],
    ['Musnad of 4 and 49 more', 50], ['Musnad of 54 and 49 more', 50], ['Musnad of 104 and 4 more', 5],
  ]);
  assert.ok(pages[2].chapters.every((chapter) => chapter.section.named));
  assert.deepEqual(pages.flatMap(({ chapters }) => chapters.map((chapter) => chapter.section.n)), sections.map(({ n }) => n));
});

test('a long title is cut at a sentence, or at a word', () => {
  assert.equal(shortTitle('On prayer'), 'On prayer');
  const words = 'the chapter on what has been said about standing in prayer ';
  assert.equal(shortTitle(`What was said on standing in prayer. ${words.repeat(3)}`), 'What was said on standing in prayer');
  assert.match(shortTitle(words.repeat(3)), /^the chapter on .*\p{L}…$/u);
  assert.ok(shortTitle(words.repeat(3)).length <= 111);
});

test('short titles keep patronymics and do not treat initials as sentence boundaries', () => {
  const title = 'The merits of al-Zubayr b. al-ʿAwwām. Ibn ʿAbbās said: He is the Prophet’s disciple and the disciples were so named for their clothing.';
  assert.equal(shortTitle(title), 'The merits of al-Zubayr b. al-ʿAwwām');
  assert.notEqual(shortTitle('The expedition of ʿAbd Allāh b. Ḥudhāfa al-Sahmī and ʿAlqama b. Mujazziz al-Mudlijī; it is also called the expedition of the Anṣār'), 'The expedition of ʿAbd Allāh b');
});

test('all bare Bukhari chapters have explicit bilingual editorial labels without rewriting source headings', () => {
  const file = JSON.parse(readFileSync(new URL('../../data/hadith/texts/sahih-al-bukhari.json', import.meta.url), 'utf8'));
  const text = prepareText(file);
  const bare = text.sections.filter(s => s.title === 'Chapter (untitled)');
  assert.equal(bare.length, 61);
  for (const s of bare) {
    const display = chapterHeading(s, file.slug);
    assert.equal(display.kind, 'editorial', String(s.n));
    assert.ok(display.title && display.ar);
    assert.match(chapterNavigationTitle(s, file.slug), /^\[Editorial\]/);
    assert.equal(s.title, 'Chapter (untitled)');
    assert.equal(s.titleAr.normalize('NFD').replace(/\p{M}/gu, '').trim(), 'باب');
  }
  const long = text.sections.filter(s => chapterHeading(s, file.slug).kind === 'abridged');
  assert.ok(long.length > 800);
  assert.ok(long.every(s => chapterHeading(s, file.slug).title.length <= 111));
  const rahman = text.sections.find(s => s.n === 2559);
  assert.ok(rahman.title.length > 3000);
  assert.equal(chapterHeading(rahman, file.slug).title, 'Sūrat al-Raḥmān…');
  assert.equal(chapterHeading(bare[0], 'other-text').kind, 'source');
  // Presentation metadata cannot change pagination, IDs, or report counts.
  assert.equal(pagesOf(text.sections).length, 108);
  assert.equal(text.sections.flatMap(s => s.records).filter(r => r.kind === 'report').length, 7394);
});
