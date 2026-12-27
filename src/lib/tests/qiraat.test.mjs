/**
 * The Qira'at Atlas: that the data accounts for every transmitter at every
 * word, that the filter means what its labels say, and that the import's
 * reading of attributions, placing and transliteration hold.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { changeQuery, describeMatches, describeRules, EVERYTHING, formHeldBy, holdersOf, matchWord, nashrHref, pickedSlots, readPlace, readQuery, saysMore, writeQuery } from '../qiraat.ts';
import { CENTERS, READERS, SLOTS, TIERS } from '../../data/quran/qiraat-readers.ts';
import { placeInVerse, words as split } from '../../../scripts/quran/lib/qiraat-align.mjs';
import { transliterate } from '../../../scripts/quran/lib/qiraat-translit.mjs';
import { resolveWitnesses } from '../../../scripts/quran/lib/qiraat-witnesses.mjs';

const DIR = new URL('../../data/quran/qiraat/', import.meta.url);
const surahs = readdirSync(DIR).map((file) => JSON.parse(readFileSync(new URL(file, DIR), 'utf8')));
const words = surahs.flatMap(({ surah, verses }) => verses.flatMap((verse) => verse.words.map((word) => ({ ...word, surah, v: verse.v, ref: `${surah}:${verse.v}`, text: verse.text }))));
const wordAt = (ref, place = 0) => words.filter((word) => word.ref === ref)[place];
const query = (choice) => ({ ...EVERYTHING, ...choice });
const slot = (id) => SLOTS.findIndex((entry) => entry.id === id);

test('the ten readers have two transmitters each, in five centers', () => {
  assert.equal(READERS.length, 10);
  assert.equal(SLOTS.length, 20);
  assert.equal(new Set([...READERS.map((r) => r.id), ...SLOTS.map((s) => s.id)]).size, 30, 'ids are unique across readers and transmitters');
  assert.deepEqual([...new Set(READERS.map((r) => r.center))], CENTERS.map((c) => c.id), 'readers follow the order of the centers');
});

test('every reading is well formed and cited', () => {
  const tiers = new Set(TIERS.map((tier) => tier.id));
  const ids = new Set();
  for (const word of words) {
    const length = word.text.split(' ').length;
    assert.ok(word.at[0] >= 1 && word.at[0] <= word.at[1] && word.at[1] <= length, `${word.ref}: word ${word.at} is inside the verse`);
    assert.ok(word.readings.length > 1, `${word.ref}: more than one form`);
    for (const reading of word.readings) {
      assert.match(reading.who, /^[#~?>|^.]{20}$/, reading.id);
      assert.ok(tiers.has(reading.tier), reading.id);
      assert.ok(reading.form && reading.latin && reading.by && nashrHref(reading.cite.d), reading.id);
      assert.ok(!/[\u2014]/.test(`${reading.by}${reading.note ?? ''}`), `${reading.id}: no em-dashes`);
      assert.ok(!ids.has(reading.id), `${reading.id} appears once`);
      ids.add(reading.id);
    }
  }
});

test('Ḥafṣ holds the printed form of every word', () => {
  for (const word of words) assert.ok(!'.?'.includes(word.readings[word.printed].who[slot('hafs')]), word.ref);
});

test('every transmitter has a form at every word, or a note says why not', () => {
  for (const word of words) {
    const missing = SLOTS.filter((_, i) => word.readings.every((reading) => reading.who[i] === '.'));
    assert.ok(!missing.length || word.note, `${word.ref}: ${missing.map((s) => s.id)}`);
  }
});

test('no transmitter holds two different forms of a word outright', () => {
  for (const word of words) {
    SLOTS.forEach((entry, i) => {
      const whole = word.readings.filter((reading) => reading.who[i] === '#');
      assert.ok(whole.length < 2, `${word.ref}: ${entry.id} has ${whole.map((r) => r.id)}`);
    });
  }
});

test('well-known divisions come out as al-Nashr has them', () => {
  const malik = wordAt('1:4');
  const holders = (reading) => holdersOf(reading).map((group) => `${group.name}: ${group.holders.map((h) => h.name).join(', ')}`);
  assert.deepEqual(holders(malik.readings[0]), ['Basra: Yaʿqūb', 'Kufa: ʿĀṣim, al-Kisāʾī, Khalaf al-ʿĀshir']);
  assert.deepEqual(holders(malik.readings[1]), ['Medina: Nāfiʿ, Abū Jaʿfar', 'Mecca: Ibn Kathīr', 'Basra: Abū ʿAmr', 'Syria: Ibn ʿĀmir', 'Kufa: Ḥamza']);
  assert.equal(malik.readings[malik.printed].latin, 'māliki');
});

test('a transmitter named alone carries the reader and how far the form is held', () => {
  const who = '....~...............';
  assert.deepEqual(holdersOf({ who }), [{ center: 'mecca', name: 'Mecca', holders: [{ name: 'al-Bazzī', aside: 'from Ibn Kathīr, by some routes' }] }]);
  assert.deepEqual(holdersOf({ who: '.'.repeat(20), outside: ['asim'] })[0].holders, [{ name: 'ʿĀṣim', aside: 'by another transmitter' }]);
});

test('with nothing chosen every word is kept and none is marked', () => {
  assert.ok(words.every((word) => matchWord(word, EVERYTHING)?.length === 0));
});

test('a reader matches where a transmitter departs from the compared one', () => {
  const word = wordAt('1:4');
  assert.deepEqual(matchWord(word, query({ who: 'warsh' })), [1]);
  assert.equal(matchWord(word, query({ who: 'kisai' })), null, 'al-Kisāʾī agrees with Ḥafṣ here');
  assert.deepEqual(matchWord(word, query({ who: 'kisai', from: 'warsh' })), [0], 'but not with Warsh');
  assert.deepEqual(matchWord(word, query({ region: 'kufa' })), [1], 'Ḥamza is the Kufan who differs');
});

test('nobody differs from the transmitter they are compared with', () => {
  for (const entry of SLOTS) {
    const own = words.filter((word) => word.readings.some((reading) => reading.who[slot(entry.id)] !== '.'));
    assert.ok(own.every((word) => matchWord(word, query({ who: entry.id, from: entry.id })) === null), entry.id);
  }
});

test('"only forms no one else holds" keeps a choice to its own readings', () => {
  for (const reader of READERS) {
    const slots = pickedSlots({ region: '', who: reader.id });
    for (const word of words) {
      for (const hit of matchWord(word, query({ who: reader.id, alone: true })) ?? []) {
        [...word.readings[hit].who].forEach((mark, i) => assert.ok('.?'.includes(mark) || slots.includes(i), `${word.ref}: ${reader.name}`));
      }
    }
  }
});

test('the tiers separate the Seven, the Three and isolated reports', () => {
  const seven = SLOTS.flatMap((entry, i) => (entry.reader.tier === 'seven' ? [i] : []));
  for (const word of words) {
    for (const hit of matchWord(word, query({ tier: 'ten' })) ?? []) {
      assert.ok(seven.every((i) => '.?'.includes(word.readings[hit].who[i])), `${word.ref}: held only among the Three`);
    }
    for (const hit of matchWord(word, query({ tier: 'isolated' })) ?? []) {
      assert.ok(word.readings[hit].tier === 'isolated' || word.readings[hit].who.includes('?'), word.ref);
    }
  }
});

test('a chosen reading sets a form into the verse only where it has just one', () => {
  const word = wordAt('1:4');
  assert.equal(formHeldBy(word, pickedSlots({ region: '', who: 'nafi' })), 1);
  const divided = { readings: [{ who: '#...................' }, { who: '.#..................' }] };
  assert.equal(formHeldBy(divided, [0, 1]), null, 'the two transmitters differ');
  assert.equal(formHeldBy(divided, [0]), 0);
});

test('an address restores the filter and drops what it does not know', () => {
  const chosen = query({ region: 'medina', who: 'warsh', tier: 'seven', type: 'meaning', rasm: 'codices', from: 'qalun', alone: true });
  assert.deepEqual(readQuery(writeQuery(new URLSearchParams(), chosen)), chosen);
  assert.equal(writeQuery(new URLSearchParams('at=2'), EVERYTHING).toString(), 'at=2');
  assert.deepEqual(readQuery(new URLSearchParams('region=mars&reader=x&tier=y&type=v&rasm=w&from=z&alone=no')), EVERYTHING);
  assert.equal(readQuery(new URLSearchParams('region=kufa&reader=warsh')).who, '', 'a reader outside the center is dropped');
  const oneRule = query({ who: 'warsh', view: 'rules', rule: 'mim' });
  assert.equal(writeQuery(new URLSearchParams(), oneRule).toString(), 'reader=warsh&rule=mim');
  assert.deepEqual(readQuery(new URLSearchParams('reader=warsh&rule=mim')), oneRule);
  assert.deepEqual(readQuery(new URLSearchParams('view=both')), query({ view: 'both' }));
  assert.deepEqual(readQuery(new URLSearchParams('view=all&rule=%3Cb%3E')), EVERYTHING);
});

test('choices that exclude each other are not kept together', () => {
  const meaning = query({ type: 'meaning', rasm: 'any' });
  assert.deepEqual(changeQuery(meaning, { view: 'rules' }), query({ view: 'rules' }), 'the rules have no type and no skeletal text');
  assert.deepEqual(changeQuery(meaning, { view: 'both' }), query({ type: 'meaning', rasm: 'any', view: 'both' }));
  assert.deepEqual(changeQuery(EVERYTHING, { rule: 'mim' }), query({ view: 'rules', rule: 'mim' }), 'a rule is looked for among the rules');
  assert.deepEqual(changeQuery(query({ view: 'rules', rule: 'mim' }), { view: '' }), EVERYTHING, 'leaving the rules drops the rule');
});

test('an attribution is repeated only where it says more than the names', () => {
  assert.equal(saysMore('Yaʿqūb'), false);
  assert.equal(saysMore('Nāfiʿ, Ibn Kathīr and Abū ʿAmr'), false);
  assert.equal(saysMore('Remaining readers'), false);
  assert.equal(saysMore('Ruways from the route of al-Tammār'), true);
});

test('a place is read from a verse, a number or a name', () => {
  const names = JSON.parse(readFileSync(new URL('../../data/quran/quran-sura-names.json', import.meta.url), 'utf8'));
  assert.deepEqual(readPlace('2:125', names), { surah: 2, verse: 125 });
  assert.deepEqual(readPlace(' 18 ', names), { surah: 18 });
  assert.deepEqual(readPlace('al-kahf', names), { surah: 18 });
  assert.deepEqual(readPlace('nisa', names), { surah: 4 });
  assert.equal(readPlace('115', names), null);
  assert.equal(readPlace('', names), null);
});

test('the summary says what was compared', () => {
  assert.equal(describeMatches(query({ who: 'warsh' }), 1, 1, ''), '1 word in 1 verse where Warsh from Nāfiʿ differs from Ḥafṣ.');
  assert.equal(describeMatches(query({ who: 'warsh', alone: true }), 0, 0, ' of al-Fātiḥa'), 'No word of al-Fātiḥa where Warsh from Nāfiʿ differs from Ḥafṣ, in a form no one else holds.');
  assert.match(describeMatches(query({ who: 'hafs' }), 0, 0, ''), /being compared with/);
  assert.equal(describeMatches(EVERYTHING, 2452, 1823, ''), '2,452 words in 1,823 verses where the ten readings differ.');
  assert.equal(describeRules(query({ who: 'warsh' }), 1034, 261), 'General rules: 1,034 places in 261 verses where Warsh from Nāfiʿ differs from Ḥafṣ.');
  assert.equal(describeRules(EVERYTHING, 0, 0, 'The plural mīm'), 'The plural mīm: no place where the ten readers divide.');
  assert.match(describeRules(query({ view: 'both', type: 'meaning' }), 0, 0), /change only the sound/);
});

test('the import places a word by the text around it and transliterates its form', () => {
  const verse = split('مَالِكِ يَوْمِ الدِّينِ');
  assert.deepEqual(placeInVerse({ before: '', after: 'يَوْمِ الدِّينِ' }, verse), [1, 1]);
  assert.equal(transliterate('مَالِكِ'), 'māliki');
  assert.equal(transliterate('بِالْحَقِّ'), 'bi-l-ḥaqqi');
});

/* ── Words the catalogs leave out ─────────────────────────────── */

const supplement = JSON.parse(readFileSync(new URL('../../../scripts/quran/lib/qiraat-supplement.json', import.meta.url), 'utf8'));
const at = (ref) => words.find((word) => `${word.ref}:${word.at[0]}` === ref);
const holds = (ref, form, ...ids) => {
  const reading = at(ref).readings.find((entry) => entry.latin === form);
  for (const id of ids) assert.equal(reading?.who[slot(id)], '#', `${ref} ${form}: ${id}`);
};

test('every word of the supplement is in the Atlas, in the forms and from the page written for it', () => {
  for (const { cite, readings, words: places } of supplement.groups) {
    assert.ok(nashrHref(cite.d) && 'j' in cite, JSON.stringify(cite));
    for (const [ref, place] of Object.entries(places)) {
      const word = at(ref);
      assert.deepEqual(word?.readings.map((reading) => reading.form), place.forms, ref);
      assert.ok(word.readings.every((reading) => reading.id.startsWith('NS-') && reading.cite.d === cite.d), ref);
      assert.equal(word.readings.length, readings.length, ref);
    }
  }
  for (const [ref, note] of Object.entries(supplement.notes)) assert.equal(at(ref)?.note, note, ref);
});

test('a word that recurs is listed at every verse where it occurs', () => {
  const quran = Object.entries(JSON.parse(readFileSync(new URL('../../data/quran/quran-verses.json', import.meta.url), 'utf8')));
  const bare = (word) => word.normalize('NFC').replace(/[^\u0621-\u064a\u0671]/g, '');
  const families = [
    ['buyūt', /بيوت/, /b[iu]yūt/],
    ['ʿuyūn', /^و?(ٱل)?عيون/, /ʿuyūn/],
    ['ṣirāṭ', /صرط/, /ṣirāṭ/],
    ['riḍwān', /^و?رضون$/, /riḍwān/],
    ['huzuwan', /هزوا/, /huzuwan/],
    ['nabī', /^[وفبلك]?(ٱل|ل)?نبي?ى?(ا|هم|ون|ۦن)?$/, /nabiyy/],
    ['nabiyyūn', /^[وب]?ٱلنبي(ن|ون)$/, /nabiyy[īū]n/],
    ['anbiyāʾ', /أنبيآء/, /anbiyāʾ/],
    ['nubuwwa', /ٱلنبوة/, /nubuwwa/],
  ];
  for (const [name, spelled, form] of families) {
    const verses = quran.filter(([, verse]) => verse.ar.split(' ').some((word) => spelled.test(bare(word)))).map(([ref]) => ref);
    const listed = new Set(words.filter((word) => word.readings.some((reading) => form.test(reading.latin))).map((word) => word.ref));
    assert.ok(verses.length > 4, name);
    assert.deepEqual(verses.filter((ref) => !listed.has(ref)), [], name);
  }
});

test('the added words come out as al-Nashr has them', () => {
  holds('7:123:3', 'āmantum', 'hafs', 'ruways');
  holds('7:123:3', 'a-āmantum', 'qalun', 'bazzi', 'khallad', 'shuba');
  holds('13:5:8', 'innā', 'warsh', 'duri-kisai', 'rawh');
  holds('27:67:8', 'innanā', 'hisham', 'ibn-dhakwan', 'abu-al-harith');
  holds('18:95:3', 'makkananī', 'bazzi', 'qunbul');
  holds('36:24:1', 'inniya', 'qalun', 'susi', 'ibn-wardan');
  holds('36:24:1', 'innī', 'bazzi', 'hafs', 'hisham');
  holds('2:173:13', 'fa-mani', 'shuba', 'khallad', 'duri-amr', 'ruways');
  holds('34:22:1', 'qulu', 'susi', 'warsh', 'idris');
  holds('11:27:19', 'bādiʾa', 'duri-amr', 'susi');
  assert.equal(at('33:53:8').readings[0].who[slot('qalun')], '|', 'Qālūn has the hamza of nabīʾ here in pause alone');
  assert.equal(at('3:143:3').readings[0].tier, 'isolated', 'the doubled tāʾ that only al-Dānī reports');
});

test('the corrected words have the readers the evidence gives them', () => {
  holds('7:186:7', 'wa-yadharuhum', 'duri-amr', 'susi', 'ruways', 'rawh', 'shuba', 'hafs');
  holds('7:186:7', 'wa-nadharuhum', 'qalun', 'warsh', 'ibn-wardan', 'ibn-jammaz', 'bazzi', 'qunbul', 'hisham', 'ibn-dhakwan');
  assert.match(at('7:186:7').note, /Abū ʿAmr/, 'the reader is told that the Atlas departs from the printed al-Nashr');
  holds('69:42:6', 'tadhakkarūna', 'hafs', 'khalaf-hamza', 'khallad', 'abu-al-harith', 'duri-kisai', 'ishaq', 'idris');
  holds('69:42:6', 'tadhdhakkarūna', 'qalun', 'warsh', 'ibn-wardan', 'ibn-jammaz', 'duri-amr', 'susi', 'shuba');
});

test('Ibn ʿĀmir alone reads ayyuhu, at its three places', () => {
  for (const ref of ['24:31:75', '43:49:3', '55:31:3']) {
    holds(ref, 'ayyuhu', 'hisham', 'ibn-dhakwan');
    assert.equal(at(ref).readings.find((reading) => reading.latin === 'ayyuha').who.replaceAll('#', '').length, 2, ref);
  }
});

test('a citation leads to its own page at Shamela', () => {
  /* Each looked up there, by the volume and page in its title. */
  assert.equal(nashrHref('1:271–272'), 'https://shamela.ws/book/22642/279');
  assert.equal(nashrHref('2:142'), 'https://shamela.ws/book/22642/640');
  assert.equal(nashrHref('2:330–333'), 'https://shamela.ws/book/22642/828');
  assert.throws(() => nashrHref('p. 12'), /not a volume and page/);
});

test('the light dhāl of tadhakkarūna is never given to those who double it', () => {
  const light = ['hafs', 'khalaf-hamza', 'khallad', 'abu-al-harith', 'duri-kisai', 'ishaq', 'idris'].map(slot);
  for (const word of words) {
    const form = word.readings.find((reading) => reading.latin === 'tadhakkarūna');
    if (form) [...form.who].forEach((mark, i) => assert.equal(mark, light.includes(i) ? '#' : '.', `${word.ref}: ${SLOTS[i].id}`));
  }
});

test('a reading from the supplement carries its witnesses in notation', () => {
  const resolved = resolveWitnesses([
    { id: 'a', attribution: 'Nāfiʿ, by any wording', notation: 'nafi hisham~' },
    { id: 'b', attribution: 'The others', notation: 'rest' },
  ]);
  const extent = (id, name) => resolved.get(id).witnesses.find((w) => w.slot === name)?.extent;
  assert.deepEqual([extent('a', 'warsh'), extent('a', 'hisham'), extent('b', 'hisham'), extent('b', 'warsh')], ['all', 'some', 'some', undefined]);
  assert.equal(resolved.get('a').wording, 'Nāfiʿ, by any wording');
});

test('"remaining readers" are those no other form names', () => {
  const resolved = resolveWitnesses([
    { id: 'a', attribution: 'Nāfiʿ; Ḥafṣ' },
    { id: 'b', attribution: 'Remaining readers' },
  ].map((entry) => ({ ...entry, who: entry.attribution })));
  const marks = (id) => new Set(resolved.get(id).witnesses.map((w) => w.slot));
  assert.ok(marks('a').has('hafs') && !marks('b').has('hafs'));
  assert.equal(marks('a').size + marks('b').size, 20);
});
