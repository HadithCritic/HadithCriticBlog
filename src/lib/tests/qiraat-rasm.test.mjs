/**
 * The skeletal text of the Atlas's readings: that every entry fits the forms
 * it was written for, that its groups follow the letters, and that the filter
 * keeps a word only where the letters change.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describeMatches, EVERYTHING, matchWord } from '../qiraat.ts';
import { hasRasm, rasmFor, rasmNote } from '../qiraat-rasm.ts';
import { SLOTS } from '../../data/quran/qiraat-readers.ts';

const DATA = new URL('../../data/quran/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, DATA), 'utf8'));
const entries = read('qiraat-rasm.json');
const words = readdirSync(new URL('qiraat/', DATA)).map((file) => read(`qiraat/${file}`)).flatMap(({ surah, verses }) =>
  verses.flatMap((verse) => verse.words.map((word) => {
    const ref = `${surah}:${verse.v}:${word.at[0]}`;
    return { ...word, ref, rasm: rasmFor(entries[ref], word.readings.map((reading) => reading.latin), ref) };
  })));
const wordAt = (ref) => words.find((word) => word.ref === ref);
const query = (choice) => ({ ...EVERYTHING, ...choice });
const slot = (id) => SLOTS.findIndex((entry) => entry.id === id);

/* A form in the letters of an unpointed text. Alif and hamza are left out,
   because the early codices leave so many alifs unwritten. */
const SAME = { ت: 'ب', ث: 'ب', ن: 'ب', ي: 'ب', ج: 'ح', خ: 'ح', ذ: 'د', ز: 'ر', ش: 'س', ض: 'ص', ظ: 'ط', غ: 'ع', ق: 'ف', ى: 'ب', ة: 'ه' };
const letters = (form) => [...form.normalize('NFC')].filter((c) => /[ء-ي]/.test(c) && !'ءأإآاـؤئ'.includes(c)).map((c) => SAME[c] ?? c).join('');

test('every entry is for a word of the Atlas, in the order of its forms', () => {
  const refs = new Set(words.map((word) => word.ref));
  assert.deepEqual(Object.keys(entries).filter((ref) => !refs.has(ref)), []);
  assert.throws(() => rasmFor(entries['5:53:1'], ['wa-yaqūlu', 'yaqūlu'], '5:53:1'), /5:53:1/);
  assert.equal(rasmFor(undefined, ['a', 'b'], '1:1:1'), undefined);
});

test('every entry separates its forms, and says what the codices have', () => {
  for (const [ref, entry] of Object.entries(entries)) {
    assert.ok(['codices', 'letters', 'yaa'].includes(entry.kind), ref);
    assert.match(entry.spelling, /^0[0-9]+$/, ref);
    assert.ok(new Set(entry.spelling).size > 1, `${ref}: more than one spelling`);
    if (entry.kind === 'yaa') {
      assert.ok(!entry.note && !entry.cite, ref);
      continue;
    }
    assert.match(entry.note, /^[A-Z][^"'\u2013\u2014]*\.$/, `${ref}: ${entry.note}`);
    assert.match(entry.cite, /^(al-Dānī, al-Muqniʿ|Abū Dāwūd, Mukhtaṣar al-tabyīn, vol\. \d|Ibn al-Jazarī, al-Nashr, ed\. al-Ḍabbāʿ, vol\. \d), pp?\. \d+(–\d+)?$/, `${ref}: ${entry.cite}`);
  }
});

test('forms with the same letters are never set apart, save by an alif the sources record', () => {
  const byAlif = Object.keys(entries).filter((ref) => {
    const { readings, rasm } = wordAt(ref);
    return readings.some((a, i) => readings.some((b, j) => rasm.spelling[i] !== rasm.spelling[j] && letters(a.form) === letters(b.form)));
  });
  /* The seat of a hamza at 6:137, a yāʾ or a wāw; and two nūns that Ḥamza merges into one at 27:36. */
  const seen = ['6:137:2', '27:36:5'];
  assert.deepEqual(byAlif.filter((ref) => !/alif|qul\b|lā\b/.test(entries[ref].note ?? '')), seen);
});

test('a final yāʾ is all that separates the forms filed under it', () => {
  for (const [ref, entry] of Object.entries(entries)) {
    if (entry.kind !== 'yaa') continue;
    const forms = wordAt(ref).readings.map((reading) => reading.latin);
    const long = forms.filter((form) => /(ī|iya)(?= |$)/.test(form));
    assert.ok(long.length > 0 && long.length < forms.length, `${ref}: ${forms}`);
  }
});

test('the filter keeps the words it names and marks the forms spelled otherwise', () => {
  const kept = (rasm) => words.filter((word) => matchWord(word, query({ rasm })) !== null);
  assert.deepEqual(kept('any').map((word) => word.ref).sort(), Object.keys(entries).filter((ref) => entries[ref].kind !== 'yaa').sort());
  assert.ok(kept('codices').every((word) => word.rasm.kind === 'codices'));
  assert.ok(kept('yaa').every((word) => word.rasm.kind === 'yaa'));
  assert.deepEqual(matchWord(wordAt('2:116:1'), query({ rasm: 'any' })), [0], 'Ḥafṣ has the wāw');
  assert.deepEqual(matchWord(wordAt('2:116:1'), query({ rasm: 'any', from: 'hisham' })), [1], 'Hishām does not');
  assert.equal(matchWord(wordAt('1:4:1'), query({ rasm: 'any' })), null, 'māliki and maliki are written alike');
});

test('with a reader chosen, only their departures in the letters count', () => {
  const word = wordAt('5:53:1');
  assert.deepEqual(matchWord(word, query({ who: 'abu-amr' })), [1], 'Abū ʿAmr differs in a vowel');
  assert.equal(matchWord(word, query({ who: 'abu-amr', rasm: 'any' })), null, 'but has the same letters');
  assert.deepEqual(matchWord(word, query({ who: 'nafi', rasm: 'any' })), [0]);
  for (const from of ['hafs', 'warsh', 'ibn-dhakwan']) {
    for (const { id } of SLOTS) {
      for (const candidate of words.filter((entry) => hasRasm(entry.rasm, 'any'))) {
        const hits = matchWord(candidate, query({ who: id, rasm: 'any', from })) ?? [];
        const own = candidate.readings.flatMap((reading, i) => (reading.who[slot(from)] === '#' ? [candidate.rasm.spelling[i]] : []));
        assert.ok(hits.every((i) => !own.includes(candidate.rasm.spelling[i])), `${candidate.ref}: ${id} against ${from}`);
      }
    }
  }
});

test('a compared transmitter with both spellings rules out neither', () => {
  const word = { rasm: { kind: 'codices', spelling: '01' }, readings: [{ who: '#~..................', tier: 'seven' }, { who: '.~..................', tier: 'seven' }] };
  const from = SLOTS[1].id;
  assert.deepEqual(matchWord(word, query({ rasm: 'any', from })), [], 'the word stays and no form is marked');
  assert.deepEqual(matchWord(word, query({ rasm: 'any', from, who: SLOTS[0].id })), [0]);
});

test('the summary and the note say what differs', () => {
  assert.equal(describeMatches(query({ rasm: 'any' }), 2, 1, ''), '2 words in 1 verse where the ten readings differ in the skeletal text.');
  assert.equal(describeMatches(query({ rasm: 'yaa', who: 'warsh' }), 1, 1, ''), '1 word in 1 verse where Warsh from Nāfiʿ differs from Ḥafṣ in a final yāʾ only.');
  assert.equal(describeMatches(query({ rasm: 'any', tier: 'ten' }), 1, 1, ''), '1 word in 1 verse with a form that only the Three hold, different from Ḥafṣ in the skeletal text.');
  assert.equal(rasmNote({}), 'The forms differ in a final yāʾ.');
  assert.equal(rasmNote(entries['2:116:1']), entries['2:116:1'].note);
});
