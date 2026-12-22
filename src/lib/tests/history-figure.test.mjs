/**
 * The histories drawn to scale: that a figure accounts for the whole book, and
 * that pages the source leaves unheaded are named by their own first words.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHistoryBook } from '../history-book.ts';
import { bookChart, longestLines, pageStrip, STRIP_WIDTH, yearLengths, yearLevel } from '../history-figure.ts';
import { historySources } from '../../data/history/history.ts';

const slugs = historySources.flatMap((source) => (source.reader ? [source.reader.slug] : []));
const books = new Map(slugs.map((slug) => [slug, parseHistoryBook(slug, readFileSync(new URL(`../../data/history/readers/${slug}.html`, import.meta.url), 'utf8'))]));
const total = (values) => values.reduce((all, value) => all + value, 0);

test('a chronicle is drawn by year, with its fullest years named', () => {
  const chart = bookChart(books.get('khalifa'));
  assert.equal(chart.kind, 'years');
  assert.deepEqual([chart.from, chart.to], [1, 232]);
  const peaks = chart.bars.filter((bar) => bar.peak).map((bar) => bar.year);
  assert.deepEqual(peaks.includes(2) && peaks.includes(63) && peaks.includes(132), true);
  assert.equal(Math.max(...chart.bars.map((bar) => bar.share)), 1);
  assert.equal(chart.reigns[0].from, 1);
  assert.equal(chart.reigns.at(-1).to, 232);
});

test('the words under the years are the words of the dated reigns', () => {
  const book = books.get('khalifa');
  const dated = total([...yearLengths(book).values()]);
  const reigns = total(book.chapters.filter((chapter) => chapter.years).map((chapter) => chapter.words));
  assert.ok(dated <= reigns && dated > reigns * 0.75, `${dated} of ${reigns}`);
  assert.deepEqual([yearLevel(5), yearLevel(120), yearLevel(400), yearLevel(5000)], [1, 2, 3, 4]);
});

test('every other book is drawn in lines that hold each chapter once', () => {
  for (const [slug, book] of books) {
    const chart = bookChart(book);
    if (chart.kind === 'years') continue;
    assert.deepEqual(chart.lines.flatMap((line) => line.chapters), book.chapters.map((_, index) => index), slug);
    assert.equal(total(chart.lines.map((line) => line.words)), total(book.chapters.map((chapter) => chapter.words)), slug);
    assert.ok(Math.abs(Math.max(...chart.lines.map((line) => total(line.segments))) - 1) < 0.02, slug);
    assert.ok(chart.lines.length <= 10, `${slug} has ${chart.lines.length} lines`);
  }
});

test('the longest lines are named, in the order of the book, and the rest are counted', () => {
  for (const [slug, book] of books) {
    const chart = bookChart(book);
    if (chart.kind === 'years') continue;
    const { lines, others } = longestLines(chart, 3);
    const order = chart.lines.map((line) => line.title);
    assert.ok(lines.length > 0 && lines.length <= 3, slug);
    assert.ok(lines.every((line, i) => line.title && (i === 0 || order.indexOf(line.title) > order.indexOf(lines[i - 1].title))), slug);
    assert.equal(Math.max(...lines.map((line) => line.share)), 1, slug);
    const named = chart.lines.filter((line) => lines.some((kept) => kept.title === line.title));
    assert.equal(others + total(named.map((line) => line.chapters.length)), book.chapters.length, slug);
  }
});

test('the strip runs from the first page to the last', () => {
  for (const [slug, book] of books) {
    const first = pageStrip(book, book.pages[0]);
    const last = pageStrip(book, book.pages.at(-1));
    assert.equal(first.x, 0, slug);
    assert.equal(first.before, '', slug);
    assert.equal(last.after, '', slug);
    assert.ok(Math.abs(last.x + last.width - STRIP_WIDTH) < 1, slug);
  }
});

test('every page has an incipit that opens on a word', () => {
  for (const [slug, book] of books) {
    for (const page of book.pages) {
      assert.match(page.incipit, /^[\p{L}\p{N}]/u, `${slug} ${page.slug}`);
      assert.ok(page.incipit.split(' ').length <= 10, `${slug} ${page.slug}: ${page.incipit}`);
    }
  }
});
