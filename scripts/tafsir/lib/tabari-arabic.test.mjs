/* Tests for al-Ṭabarī's Arabic: how the source is read, and what is published. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chainEnd, findPoems, isSourceNote, lettersOf } from './tabari-arabic.mjs';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, 'src/data', file), 'utf8'));
const pad = (n) => String(n).padStart(3, '0');

test('a chain ends where the words it carries begin', () => {
  const report = 'حدثنا ابن حميد، قال: ثنا جرير، عن منصور، عن مجاهد، قال: هم الملائكة.';
  const end = chainEnd(report);
  assert.ok(end > 0);
  assert.match(report.slice(0, end), /مجاهد/);
  assert.match(report.slice(end), /هم الملائكة/);
});

test('plain prose has no poem in it', () => {
  assert.equal(findPoems('اختلف أهل التأويل في معنى ذلك، فقال بعضهم: هو علم الله.').length, 0);
});

test('the comma after a chain stays with it', () => {
  const report = 'حدثني أبو السائب، قال: ثنا أبو معاوية، عن الأعمش، عن مسلم، عن مسروق، أنه كان يقول في النازعات: هي الملائكة.';
  assert.match(report.slice(chainEnd(report)), /^أنه كان/);
});

test('a reading of the Qur’an whose ayahs are parted by stars is not a poem', () => {
  assert.equal(findPoems('ثم قال: (وفاكهة مما يتخيرون * ولحم طير مما يشتهون * وحور عين) [الواقعة: ٢٠ - ٢٢].').length, 0);
  assert.equal(findPoems('كما قال الشاعر: * إلى الحول ثم اسم السلام عليكما * يعني السلام.').length, 1);
});

test('letters are compared without marks or spaces', () => {
  assert.equal(lettersOf('قَالَ أبو، جعفر'), 'قالأبوجعفر');
  assert.equal(typeof isSourceNote('أخرجه عبد الرزاق في تفسيره 1/ 121 عن معمر به.'), 'boolean');
});

/* One pass over the published files, a surah at a time. */
const KINDS = new Set(['h', 'c', 'v', 'g', 'p']);
const RUNS = new Set(['q', 'r', 'n', 's', 'p']);
const MARKUP = /<\/?[a-z]|&(?:[a-z]+|#\d+);|\*\*|\{\{|[\ue000-\uf8ff\ufffd]/i;

test('every surah is published clean, and every note mark has its note', () => {
  const names = read('quran/quran-sura-names.json');
  for (const { n, verses } of names) {
    const file = `tafsir/tabari/ar/${pad(n)}.json`;
    const surah = read(file);
    assert.equal(surah.n, n);
    assert.doesNotMatch(JSON.stringify(surah), MARKUP, file);
    /* A mark names its note by its place in the list; a note's own number starts again on every page. */
    const marked = (id) => assert.ok(surah.notes[id]?.x.length, `${file}: note ${id}`);
    const walk = (runs) => {
      for (const run of runs) {
        if (typeof run === 'string') continue;
        assert.ok(RUNS.has(run[0]), `${file}: ${run[0]}`);
        if (run[0] === 'n') marked(run[1]);
        if (run[0] === 's') { walk(run[1]); if (run[2] !== null) marked(run[2]); }
        if (run[0] === 'p') run[1].flat().forEach(walk);
      }
    };
    for (const unit of surah.units) {
      if (unit.k !== 'intro') assert.ok(unit.s >= 1 && unit.s <= unit.e && unit.e <= verses, `${file}: unit ${unit.id}`);
      for (const segment of unit.g) {
        assert.ok(KINDS.has(segment.t), `${file}: ${segment.t}`);
        if (segment.t === 'g') segment.r.forEach((report) => { walk(report.i); walk(report.m); });
        else if (segment.t === 'p') segment.l.flat().forEach(walk);
        else walk(segment.x);
      }
    }
  }
});
