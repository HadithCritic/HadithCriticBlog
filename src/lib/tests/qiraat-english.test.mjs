/**
 * The English of the Atlas's readings: that every form of every word has it,
 * that the wording changes only where a form changes the meaning, that what is
 * highlighted is that change, and that the type filter follows from it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describeMatches, EVERYTHING, matchWord } from '../qiraat.ts';
import { englishFor, englishParts, followsVerse, senseOf, slotsOf, typeBetween, typeOf } from '../qiraat-english.ts';

const read = (dir) => {
  const url = new URL(`../../data/quran/${dir}/`, import.meta.url);
  return new Map(readdirSync(url).map((file) => JSON.parse(readFileSync(new URL(file, url), 'utf8'))).map((file) => [file.surah, file]));
};
const variants = read('qiraat');
const english = read('qiraat-english');
const words = [...variants.values()].flatMap(({ surah, verses }) => verses.flatMap((verse) => verse.words.map((word) => {
  const place = `${verse.v}:${word.at[0]}`;
  const entry = english.get(surah)?.words[place];
  return { ...word, ref: `${surah}:${place}`, forms: word.readings.map((reading) => reading.latin), entry, sense: senseOf(entry, word.readings.length) };
})));
/** Words whose English is closer to the Arabic than the translation of the verse. */
const APART = 183;
const said = (en, form) => englishParts(en, form).map((part) => part.text).join('');
const marked = (en, form) => englishParts(en, form).filter((part) => part.mark).map((part) => part.text);

test('every word has English written for its forms, in their order', () => {
  for (const { ref, forms, entry } of words) assert.doesNotThrow(() => englishFor(entry, forms, ref), ref);
  const written = [...english.values()].reduce((sum, file) => sum + Object.keys(file.words).length, 0);
  assert.equal(written, words.length, 'no English is left over from a word that is gone');
});

test('a slot has one wording for each form, and they are not all the same', () => {
  for (const { ref, forms, entry } of words) {
    for (const slot of slotsOf(entry.en)) {
      assert.equal(slot.length, forms.length, `${ref}: ${entry.en}`);
      assert.ok(new Set(slot).size > 1, `${ref}: ${entry.en}`);
    }
    assert.doesNotMatch(slotsOf(entry.en).reduce((en) => en.replace(/\{[^{}]*\}/, ''), entry.en), /[{}|]/, `${ref}: no stray slot marks`);
  }
});

test('forms with the same English say why', () => {
  for (const { ref, forms, entry } of words) {
    const differs = slotsOf(entry.en).length > 0;
    if (entry.sound) assert.ok(!differs && !entry.note, `${ref}: a word that differs in sound only has one wording and no note`);
    else if (new Set(forms.map((_, form) => said(entry.en, form))).size < forms.length) assert.ok(entry.note, `${ref}: ${entry.en}`);
  }
});

test('every form that is worded differently has a highlight, unless it only leaves words out', () => {
  for (const { ref, forms, entry } of words) {
    if (!slotsOf(entry.en).length) continue;
    const bare = forms.filter((_, form) => !marked(entry.en, form).length);
    assert.ok(bare.length < forms.length, ref);
    for (const text of forms.flatMap((_, form) => marked(entry.en, form))) {
      assert.doesNotMatch(text, /^[\s,.:;!?“”]|[\s,.:;!?“”]$/, `${ref}: “${text}”`);
    }
  }
});

test('the sentences are clean text', () => {
  for (const { ref, forms, entry } of words) {
    for (const text of [...forms.map((_, form) => said(entry.en, form)), entry.note ?? '']) {
      assert.doesNotMatch(text, /[\u2013\u2014"'{}|]| {2}|^ | $| [,.;:!?]/, `${ref}: ${text}`);
      assert.equal(text.split('“').length, text.split('”').length, `${ref}: ${text}`);
    }
  }
});

test('the printed form is worded as the verse translation has it', () => {
  const verses = JSON.parse(readFileSync(new URL('../../data/quran/quran-verses.json', import.meta.url), 'utf8'));
  const apart = words.filter(({ ref, entry, printed }) => {
    const verse = verses[ref.split(':', 2).join(':')]?.en;
    return verse && !followsVerse(entry.en, printed, verse);
  });
  /* Where the translation does not show what the forms differ in, the line is closer to the Arabic, and the page says so. */
  assert.ok(apart.every(({ entry }) => slotsOf(entry.en).length), apart.filter(({ entry }) => !slotsOf(entry.en).length).map(({ ref }) => ref).join(', '));
  assert.equal(apart.length, APART, apart.map(({ ref }) => ref).join(', '));
  assert.equal(words.find(({ ref }) => ref === '6:10:1').entry.en, 'Messengers before you have been ridiculed');
});

test('a sentence follows its verse whatever its case, stops and quotation marks', () => {
  const verse = 'He said, "You throw." Whereupon, their ropes\u2014and sticks\u2014appeared to him.';
  assert.ok(followsVerse('And he said, “You {throw|swallow}”', 0, verse));
  assert.ok(!followsVerse('And he said, “You {throw|swallow}”', 1, verse));
  assert.ok(followsVerse('Their ropes and sticks', 0, verse));
  assert.ok(!followsVerse('Their rope', 0, verse));
});

test('the highlight is the wording a form changes, without the stops around it', () => {
  assert.deepEqual(englishParts('He found it setting in a {muddy|hot} spring', 1), [
    { text: 'He found it setting in a ', mark: false },
    { text: 'hot', mark: true },
    { text: ' spring', mark: false },
  ]);
  assert.deepEqual(marked('See how We {raise|bring} the bones {up|to life}', 1), ['bring', 'to life']);
  assert.deepEqual(englishParts('A flame of fire{ and of smoke|, and smoke,} will come', 1), [
    { text: 'A flame of fire, ', mark: false },
    { text: 'and smoke', mark: true },
    { text: ', will come', mark: false },
  ]);
  assert.deepEqual(englishParts('{with |}the Scripture', 1), [{ text: 'the Scripture', mark: false }]);
});

test('English written for other forms is refused', () => {
  const entry = { forms: ['ḥamiʾatin', 'ḥāmiyatin'], en: 'A {muddy|hot} spring' };
  assert.deepEqual(englishFor(entry, ['ḥamiʾatin', 'ḥāmiyatin'], '18:86:10'), { en: entry.en });
  assert.throws(() => englishFor(entry, ['ḥāmiyatin', 'ḥamiʾatin'], '18:86:10'), /18:86:10/);
  assert.throws(() => englishFor(undefined, ['a', 'b'], '1:1:1'), /no English/);
});

/* ── Types of variant ─────────────────────────────────────────── */

const wordAt = (ref) => words.find((word) => word.ref === ref);
const query = (choice) => ({ ...EVERYTHING, ...choice });
const kept = (choice) => words.filter((word) => matchWord(word, query(choice)) !== null);

test('forms that share their English in a word where others change it say what separates them', () => {
  for (const { ref, entry, sense } of words) {
    const kinds = new Set(sense.says).size;
    const shared = kinds > 1 && kinds < sense.says.length;
    assert.equal(Boolean(entry.same), shared, `${ref}: ${entry.en}`);
    if (shared) assert.equal(entry.same === 'sound', /in pronunciation only/.test(entry.note), `${ref}: ${entry.note}`);
  }
});

test('the same two forms are never filed under grammar in one place and pronunciation in another', () => {
  const filed = new Map();
  for (const { ref, forms, sense } of words) {
    /* At 2:208 alone some take silm as Islam and salm as peace, so it has a note of its own. */
    if (typeOf(sense) === 'meaning' || ref === '2:208:7') continue;
    const key = [...forms].sort().join('|');
    const before = filed.get(key);
    if (before) assert.equal(typeOf(sense), before.type, `${ref} and ${before.ref}: ${forms}`);
    else filed.set(key, { type: typeOf(sense), ref });
  }
});

test('every word has one type, and the filter finds it there', () => {
  const [meaning, form, sound] = ['meaning', 'form', 'sound'].map((type) => kept({ type }));
  assert.equal(meaning.length + form.length + sound.length, words.length);
  assert.ok(meaning.every(({ entry }) => slotsOf(entry.en).length > 0));
  assert.ok(form.every(({ entry }) => !slotsOf(entry.en).length && entry.note));
  assert.ok(sound.every(({ entry }) => entry.sound));
  assert.deepEqual(matchWord(wordAt('18:86:10'), query({ type: 'meaning' })), [1], 'the form the printed text does not have');
});

test('with a reader chosen, the type is that of their own difference', () => {
  const word = wordAt('3:180:2');
  assert.equal(typeOf(word.sense), 'meaning');
  assert.equal(typeBetween(word.sense, 1, 2), 'sound', 'yaḥsabanna and yaḥsibanna');
  assert.equal(matchWord(word, query({ type: 'sound' })), null, 'the word as a whole changes the meaning');
  assert.deepEqual(matchWord(word, query({ type: 'sound', who: 'warsh' })), [2], 'but Warsh only pronounces it differently');
  assert.equal(matchWord(word, query({ type: 'meaning', who: 'warsh' })), null);
  assert.deepEqual(matchWord(word, query({ type: 'meaning', who: 'hamza' })), [0]);
});

test('a reader’s differences divide among the three types', () => {
  for (const who of ['warsh', 'hamza', 'ibn-dhakwan', 'yaqub', 'shuba']) {
    const all = new Set(kept({ who }).map(({ ref }) => ref));
    const typed = new Set(['meaning', 'form', 'sound'].flatMap((type) => kept({ who, type }).map(({ ref }) => ref)));
    assert.deepEqual([...typed].sort(), [...all].sort(), who);
  }
});

test('Ḥamza’s blended ṣād, which only a note records, counts as pronunciation', () => {
  const word = wordAt('1:6:2');
  const unspelled = word.readings.every((reading) => reading.who[16] === '.') ? 'khallad' : 'khalaf-hamza';
  assert.deepEqual(matchWord(word, query({ who: unspelled, type: 'sound' })) !== null, matchWord(word, query({ who: unspelled })) !== null);
  assert.equal(matchWord(word, query({ who: unspelled, type: 'form' })), null);
});

test('the summary names the type', () => {
  assert.equal(describeMatches(query({ type: 'meaning' }), 2, 1, ''), '2 words in 1 verse where the ten readings differ in meaning.');
  assert.equal(describeMatches(query({ type: 'sound', who: 'warsh' }), 1, 1, ''), '1 word in 1 verse where Warsh from Nāfiʿ differs from Ḥafṣ in pronunciation only.');
  assert.equal(describeMatches(query({ type: 'form', rasm: 'any' }), 1, 1, ''), '1 word in 1 verse where the ten readings differ in grammar or word form only, and in the skeletal text.');
});
