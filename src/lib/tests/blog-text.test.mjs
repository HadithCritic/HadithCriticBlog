import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runs, verse } from '../blog-text.ts';

test('a verse comes back as text and a link, and an unknown one stops the build', () => {
  const found = verse('25:8');
  assert.match(found.en, /You are following a bewitched man/);
  assert.equal(found.href, 'https://wikisubmission.org/quran/25:8');
  assert.throws(() => verse('25:800'), /25:800/);
});

test('runs mark a phrase and leave every character of the text in place', () => {
  const { en, ar } = verse('25:8');
  for (const [text, phrase] of [[en, 'bewitched'], [ar, 'رجلا مسحورا']]) {
    const cut = runs(text, [phrase]);
    assert.equal(cut.map((run) => run.text).join(''), text);
    assert.equal(cut.filter((run) => run.marked).length, 1);
  }
});

test('a phrase that is not in the text is an error, not a missing highlight', () => {
  assert.throws(() => runs(verse('68:2').en, ['bewitched']), /bewitched/);
});
