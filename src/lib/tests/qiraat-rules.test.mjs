/**
 * The general rules of recitation: that every rule is explained, that each
 * place names every transmitter it concerns once, that known places come out as
 * al-Nashr has them, how a verse's places are gathered and worded, and what the
 * filter keeps of them.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EVERYTHING } from '../qiraat.ts';
import { groupPlaces, matchRule, printedWay, readCite, readersOfWay } from '../qiraat-rules.ts';
import { RULE_CHAPTERS, RULES_WITHOUT_PLACES } from '../../data/quran/qiraat-rule-texts.ts';
import { SLOTS } from '../../data/quran/qiraat-readers.ts';
import { placesOf, textsOf } from '../../../scripts/quran/lib/rules/apply.mjs';
import { RULES } from '../../../scripts/quran/lib/rules/index.mjs';

const DATA = new URL('../../data/quran/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, DATA), 'utf8'));
const texts = RULE_CHAPTERS.flatMap((chapter) => chapter.rules);
const summary = read('qiraat-rules.json');
const surahs = Array.from({ length: 114 }, (_, i) => read(`qiraat-rules/${i + 1}.json`));
const slot = (id) => SLOTS.findIndex((entry) => entry.id === id);

/** The places a rule has in one verse, each way with its marks. */
function placesAt(ref, rule) {
  const [surah, v] = ref.split(':').map(Number);
  const { sets, verses } = surahs[surah - 1];
  return verses[v - 1].places.filter(([set]) => sets[set][0] === rule)
    .map(([set, from, to, forms]) => ({ from, to, note: sets[set][1], forms: forms || [], ways: Object.fromEntries(sets[set][2]) }));
}
const holds = (who, ...ids) => ids.every((id) => who[slot(id)] === '#');

test('every rule, way and note is explained, and every explanation is used', () => {
  assert.deepEqual(summary.map((rule) => rule.id), texts.map((rule) => rule.id));
  const used = new Map(texts.map((rule) => [rule.id, { ways: new Set(), notes: new Set() }]));
  for (const { sets } of surahs) {
    for (const [id, note, ways] of sets) {
      if (note) used.get(id).notes.add(note);
      ways.forEach(([way]) => used.get(id).ways.add(way));
    }
  }
  for (const { id, ways, notes = {} } of texts) {
    assert.deepEqual([...used.get(id).ways].sort(), Object.keys(ways).sort(), `${id}: ways`);
    assert.deepEqual([...used.get(id).notes].sort(), Object.keys(notes).sort(), `${id}: notes`);
  }
});

test('the texts are complete and cite al-Nashr', () => {
  for (const { id, name, ar, text, cite } of [...texts, ...RULES_WITHOUT_PLACES]) {
    assert.match(ar, /^[ء-ي ]+$/, id);
    assert.ok(name && !/[\u2014"']/.test(name + text), `${id}: plain wording`);
    assert.match(text, /[.”]$/, id);
    assert.ok(readCite(cite).length > 0, id);
  }
  const anchors = [...texts, ...RULES_WITHOUT_PLACES].map(({ id }) => id);
  assert.equal(new Set(anchors).size, anchors.length);
});

test('a citation opens the right page at Shamela', () => {
  assert.deepEqual(readCite('1:274–303'), [{ text: 'vol. 1, pp. 274–303', href: 'https://shamela.ws/book/22642/282' }]);
  assert.deepEqual(readCite('2:23–24, 2:28').map(({ text }) => text), ['vol. 2, pp. 23–24', 'vol. 2, p. 28']);
  assert.deepEqual(readCite('1:397, 2:240, 247').map(({ href }) => href), [405, 738, 745].map((page) => `https://shamela.ws/book/22642/${page}`));
  assert.throws(() => readCite('p. 12'), /not a volume/);
  assert.throws(() => readCite('2:247–240'), /not a volume/);
});

test('every place is inside its verse and gives a transmitter one full way at most', () => {
  let places = 0;
  for (const { surah, sets, verses } of surahs) {
    const listed = new Map(verses.some((verse) => !verse.text) ? read(`qiraat/${surah}.json`).verses.map((verse) => [verse.v, verse.text]) : []);
    for (const [id, , ways] of sets) {
      for (const [way, who] of ways) assert.match(who, /^[#~?>|^.]{20}$/, `${surah} ${id} ${way}`);
      SLOTS.forEach((_, i) => {
        const marks = ways.map(([, who]) => who[i]).filter((mark) => mark !== '.');
        assert.ok(marks.length < 2 || !marks.includes('#'), `${surah} ${id}: ${SLOTS[i].id} has one way in full and another`);
      });
    }
    for (const { v, text, places: held } of verses) {
      const length = (text ?? listed.get(v)).split(' ').length;
      for (const [set, from, to] of held) assert.ok(sets[set] && from >= 1 && to >= from && to <= length, `${surah}:${v}`);
      places += held.length;
    }
  }
  assert.equal(places, summary.reduce((sum, rule) => sum + rule.places, 0));
});

test('known places come out as al-Nashr has them', () => {
  const [alayhim] = placesAt('1:7', 'alayhum');
  assert.ok(holds(alayhim.ways.u, 'khalaf-hamza', 'khallad', 'ruways', 'rawh') && holds(alayhim.ways.i, 'hafs', 'warsh', 'duri-kisai'));

  const [andhartahum] = placesAt('2:6', 'two-a');
  assert.ok(holds(andhartahum.ways.both, 'hafs', 'rawh', 'idris') && holds(andhartahum.ways['soft-alif'], 'qalun', 'susi'));

  /* The tāʾ of raḥmat is open at 2:218 and closed at 2:157. */
  assert.ok(holds(placesAt('2:218', 'open-ta')[0].ways.h, 'bazzi', 'duri-amr', 'ruways', 'abu-al-harith'));
  assert.deepEqual(placesAt('2:157', 'open-ta'), []);

  assert.equal(summary.find((rule) => rule.id === 'pause-hafs').places, 4);
  assert.deepEqual(placesAt('9:1', 'basmala'), []);
  assert.equal(placesAt('10:1', 'basmala').length, 1);
});

test('a reader with another word is left out of a rule that does not touch it', () => {
  /* Only Ibn Kathīr reads 3:73 as a question, so no one else has two hamzas there. */
  const [question] = placesAt('3:73', 'two-a');
  assert.deepEqual(Object.keys(question.ways), ['soft']);
  assert.equal([...question.ways.soft].filter((mark) => mark !== '.').length, 2);
});

test('a form is written in the word of those who read it', () => {
  /* Warsh has a hamza in kufuʾan at 112:4, where the printed text has a wāw. */
  assert.deepEqual(placesAt('112:4', 'moved')[0].forms, [0, 'كُفُؤَنَ احَدٌ']);
});

test('the stored places are what the rules give', () => {
  const { sets, verses } = surahs[0];
  const listed = new Map(read('qiraat/1.json').verses.map((verse) => [verse.v, verse]));
  const built = verses.map(({ v, text }) => {
    const tokens = (text ?? listed.get(v).text).split(' ');
    return { ref: `1:${v}`, surah: 1, v, tokens, texts: textsOf(`1:${v}`, tokens, listed.get(v)?.words ?? []) };
  });
  built.forEach((verse, i) => {
    const found = RULES.flatMap((rule) => placesOf(rule, verse, built[i + 1] ?? null).map((place) => [rule.id, ...place.at, place.ways.map(({ id, who }) => [id, who])]));
    assert.deepEqual(verses[i].places.map(([set, from, to]) => [sets[set][0], from, to, sets[set][2]]), found, verse.ref);
  });
});

test('places are gathered under their rules, each word once', () => {
  const sets = [['second', 0, [['a', ''], ['b', '']]], ['first', 'why', [['a', ''], ['b', '']]]];
  const places = [[0, 1, 1, [0, 'B1']], [1, 2, 3], [0, 3, 3, [0, 'B3'], 'other'], [0, 1, 1, [0, 'B1']]];
  assert.deepEqual(groupPlaces(places, sets, 'one two three', ['first', 'second']), [
    [1, ['two three'], [[], []], 1],
    [0, ['one', 'other'], [[], ['B1', 'B3']], 3],
  ]);
});

test('the readers of a way are named, or are the others', () => {
  const plain = '#~##################';
  const other = '.~..................';
  assert.equal(readersOfWay(plain, [plain, other]), 'The others; by some routes: Warsh\u00a0from\u00a0Nāfiʿ');
  assert.equal(readersOfWay(other, [plain, other]), 'By some routes: Warsh\u00a0from\u00a0Nāfiʿ');
  /* Someone in neither way has another word, so "the others" would claim too much. */
  const missing = '#.##################';
  assert.match(readersOfWay(missing, [missing, '....................']), /^Qālūn\u00a0from\u00a0Nāfiʿ, Abū\u00a0Jaʿfar/);
});

test('the filter keeps the ways in which a reader departs from the printed text', () => {
  const { sets } = surahs[1];
  const query = (chosen) => ({ ...EVERYTHING, ...chosen });
  const plural = sets.find(([rule, , ways]) => rule === 'mim-hamza' && ways.length === 2);
  const long = plural[2].findIndex(([way]) => way === 'long');
  assert.deepEqual(matchRule(plural, 'pronouns', EVERYTHING), [], 'with nothing chosen it is kept and none is marked');
  assert.deepEqual(matchRule(plural, 'pronouns', query({ who: 'warsh' })), [long]);
  assert.equal(matchRule(plural, 'pronouns', query({ who: 'shuba' })), null);
  assert.equal(matchRule(plural, 'pronouns', query({ who: 'warsh', from: 'warsh' })), null, 'nobody departs from themselves');
  assert.equal(matchRule(plural, 'pronouns', query({ type: 'meaning' })), null, 'the rules change only the sound');

  for (const set of sets) assert.equal(matchRule(set, 'any', query({ who: 'hafs' })), null, 'Ḥafṣ never departs from the printed text');
});

test('one rule or one chapter can be asked for', () => {
  const set = ['mim', 0, [['plain', '####################']]];
  assert.deepEqual(matchRule(set, 'pronouns', { ...EVERYTHING, rule: 'mim' }), []);
  assert.deepEqual(matchRule(set, 'pronouns', { ...EVERYTHING, rule: 'chapter-pronouns' }), []);
  assert.equal(matchRule(set, 'pronouns', { ...EVERYTHING, rule: 'qad' }), null);
  assert.equal(matchRule(set, 'pronouns', { ...EVERYTHING, rule: 'chapter-stopping' }), null);
});

test('the way of the printed text is the one Ḥafṣ has', () => {
  const with13 = (mark) => `.............${mark}......`;
  assert.equal(slot('hafs'), 13);
  assert.equal(printedWay([['a', with13('~')], ['b', with13('#')]]), 1);
  assert.equal(printedWay([['a', with13('.')], ['b', with13('~')]]), 1);
  assert.equal(printedWay([['a', with13('.')]]), -1, 'Ḥafṣ has another word there');
});
