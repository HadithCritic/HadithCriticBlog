/**
 * The importer of the hadith texts (scripts/hadith/): what it reads, how it
 * divides a report, and what it leaves out.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../../../scripts/hadith/lib/csv.mjs';
import { pairedParts } from '../../../scripts/hadith/lib/segments.mjs';
import { withSymbols } from '../../../scripts/hadith/lib/honorifics.mjs';
import { headingOf, kindOf, notesOf, sectionsOf, speakerOf, withoutLoneChapter } from '../../../scripts/hadith/lib/records.mjs';

const TEXT = { compiler_short: 'Abū ʿUbayd' };
const row = (fields) => ({
  id: '1', record_type: 'report', hadith_no: '1', page_start: '10', page_end: '', chapter_no: '1', chapter_en: '', chapter_ar: '',
  isnad_ar: 'حدثنا سفيان', isnad_en: 'Sufyān narrated to us:', matn_ar: 'قال نعم', matn_en: 'He said: Yes.',
  full_text_ar: 'حدثنا سفيان قال نعم', full_text_en: 'Sufyān narrated to us: He said: Yes.',
  ...fields,
});
const letters = (text) => text.replace(/[^\p{L}\p{N}]+/gu, '');

test('a CSV field may hold commas, quotes and line breaks', () => {
  assert.deepEqual(parseCsv('\uFEFFid,text\r\n1,"a, ""b""\nc"\r\n'), [{ id: '1', text: 'a, "b"\nc' }]);
});

test('a row with the wrong number of fields stops the import', () => {
  assert.throws(() => parseCsv('id,text\n1\n'));
});

test('a report is cut into its chain and wording, in both languages', () => {
  const { parts, whole } = pairedParts(row());
  assert.deepEqual(parts.map((part) => part.type), ['isnad', 'matn']);
  assert.equal(parts[1].en, 'He said: Yes.');
  assert.equal(whole, false);
});

test('words that no column holds are kept', () => {
  const { parts } = pairedParts(row({ full_text_ar: 'حدثنا سفيان قال نعم ثم سكت', full_text_en: 'Sufyān narrated to us: He said: Yes. Then he fell silent.' }));
  assert.equal(letters(parts.map((part) => part.en).join(' ')), letters('Sufyān narrated to us: He said: Yes. Then he fell silent.'));
  assert.equal(letters(parts.map((part) => part.ar).join(' ')), letters('حدثنا سفيان قال نعم ثم سكت'));
});

test('a report whose columns do not match its text is given whole', () => {
  const { parts, whole } = pairedParts(row({ matn_en: 'Something else entirely.' }));
  assert.equal(whole, true);
  assert.deepEqual(parts.map((part) => part.type), ['text']);
});

test('an unknown kind of record stops the import', () => {
  assert.equal(kindOf('report'), 'report');
  assert.throws(() => kindOf('something_new'), /Unknown record type/);
});

test('a heading loses the word Chapter and the file’s own numbering', () => {
  assert.equal(headingOf('Chapter: on prayer', 'en'), 'On prayer');
  assert.equal(headingOf('3 - Collecting Jizya', 'en'), 'Collecting Jizya');
  assert.equal(headingOf('باب الصلاة .', 'ar'), 'باب الصلاة');
});

test('a remark is credited only to a name', () => {
  assert.equal(speakerOf('al-Zuhrī; gloss on the wording', 'Abū ʿUbayd'), 'al-Zuhrī');
  assert.equal(speakerOf('Abū ʿUbayd’s interpretation', 'Abū ʿUbayd'), 'Abū ʿUbayd');
  assert.equal(speakerOf('Unspecified explanatory speaker', 'Abū ʿUbayd'), null);
  assert.equal(speakerOf('', 'Abū ʿUbayd'), null);
});

test('review logs are never published, and notes on the files are dropped', () => {
  const { sections } = sectionsOf([row({ review_notes: 'checked against C:\\Users\\someone', editorial_note_en: 'A word is missing here.' })], TEXT);
  assert.ok(!JSON.stringify(sections).includes('checked against'));
  assert.deepEqual(sections[0].records[0].notes, [{ by: 'edition', en: 'A word is missing here.' }]);
  assert.deepEqual(notesOf({ english_display_note: 'The full-text fields were copied for filtering.' }), []);
});

test('rows are grouped by chapter, and a heading row is not printed twice', () => {
  const chapter = { chapter_no: '2', chapter_en: 'Prayer', chapter_ar: 'باب الصلاة' };
  const { sections, warnings } = sectionsOf([
    row(),
    row({ id: '2', record_type: 'heading', hadith_no: '', ...chapter, full_text_ar: 'باب الصلاة', full_text_en: 'Prayer', isnad_ar: '', isnad_en: '', matn_ar: '', matn_en: '' }),
    row({ id: '3', hadith_no: '2', ...chapter }),
  ], TEXT);
  assert.deepEqual(sections.map((section) => section.records.length), [1, 1]);
  assert.equal(sections[1].en, 'Prayer');
  assert.deepEqual(warnings.headings, []);
});

test('the word Chapter alone at the end of a report is dropped', () => {
  const text = (ar, en) => ({ type: 'text', ar, en });
  const matn = { type: 'matn', ar: 'قال نعم.', en: 'He said yes.' };
  assert.deepEqual(withoutLoneChapter([matn, text('بَابٌ', 'Chapter.')]), [matn]);
  assert.deepEqual(withoutLoneChapter([text('هذا حديث صحيح. (108) بَابٌ', 'This is a sound report. (108) Chapter.')]),
    [text('هذا حديث صحيح.', 'This is a sound report.')]);
  const inSentence = [text('نضع هذا الحديث في كل باب.', 'We place this report in every chapter.')];
  assert.deepEqual(withoutLoneChapter(inSentence), inSentence);
});

test('footnote numbers of the edition are taken out without joining words, and verse numbers stay', () => {
  const given = { full_text_ar: 'قال(2)نعم {آية (3)} تم (4).', full_text_en: 'He said (2) yes “verse (3)” done (4).', isnad_ar: '', isnad_en: '', matn_ar: '', matn_en: '' };
  const { sections } = sectionsOf([row(given)], { ...TEXT, footnotes: true });
  assert.equal(sections[0].records[0].parts[0].ar, 'قال نعم {آية (3)} تم.');
});

test('library.json decides which notes are published, and whether the file’s books divide the text', () => {
  const rows = [
    row({ book_no: '1', book_en: 'Purity', book_ar: 'الطهارة', editorial_note_en: 'End of the volume.', translator_notes: 'A play on words.' }),
    row({ id: '2', hadith_no: '2', book_no: '2', book_en: 'Prayer', book_ar: 'الصلاة' }),
  ];
  const divided = sectionsOf(rows, { ...TEXT, notes: ['translator'] }).sections;
  assert.deepEqual(divided.map((section) => section.part?.en), ['Purity', 'Prayer']);
  assert.deepEqual(divided[0].records[0].notes, [{ by: 'translator', en: 'A play on words.' }]);
  const whole = sectionsOf(rows, { ...TEXT, notes: [], parts: false }).sections;
  assert.equal(whole.length, 1);
  assert.ok(!('notes' in whole[0].records[0]));
});

test('an honorific spelled out after a name becomes its symbol', () => {
  const cases = [
    ['What Rāfiʿ b. Khadīj (may God be pleased with him) narrated from the Prophet ﷺ', 'What Rāfiʿ b. Khadīj ﵁ narrated from the Prophet ﷺ'],
    ['Musnad of ʿĀʾisha, may God be pleased with her', 'Musnad of ʿĀʾisha ﵂'],
    ['From Ibn ʿUmar, may God be pleased with them both, from the Prophet (ﷺ)', 'From Ibn ʿUmar ﵄, from the Prophet ﷺ'],
    ['ʿAlī, may God be pleased with him, said: Yes.', 'ʿAlī ﵁ said: Yes.'],
    ['The Hour and Jesus Son of Mary (Peace Be upon Him)', 'The Hour and Jesus Son of Mary ﵇'],
    ['Mention of al-Ḥasan, May God Be Pleased With Him', 'Mention of al-Ḥasan ﵁'],
    ['Mālik (may God have mercy on him)', 'Mālik ﵀'],
    ['The Prophet, may God bless him and his family and grant them peace', 'The Prophet ﵌'],
  ];
  for (const [given, expected] of cases) assert.equal(withSymbols(given, ''), expected);
});

test('the Arabic decides which honorific is meant', () => {
  assert.equal(withSymbols('The Prophet, peace be upon him, said:', 'قال النبي صلى الله عليه وسلم'), 'The Prophet ﷺ said:');
  assert.equal(withSymbols('Moses, peace be upon him, said:', 'قال موسى عليه السلام'), 'Moses ﵇ said:');
  assert.equal(withSymbols('The Prophet ﷺ said: Gabriel, peace be upon him, came to me.', 'قال النبي صلى الله عليه وسلم أتاني جبريل'),
    'The Prophet ﷺ said: Gabriel ﵇ came to me.');
  assert.equal(withSymbols('Jābir (may God be pleased with them)', 'جابر رَضِيَ اللَّهُ عَنْهُمَا'), 'Jābir ﵄');
  assert.equal(withSymbols('God, Mighty and Majestic, said:', 'قال الله عَزَّ وَجَلَّ'), 'God ﷿ said:');
  assert.equal(withSymbols('Our Lord, Blessed and Exalted, descends', 'ينزل ربنا تبارك وتعالى'), 'Our Lord ﵎ descends');
});

test('a prayer that is part of what is said stays in words', () => {
  const spoken = [
    'He said: “May God have mercy on him.”',
    'O God, forgive him; O God, have mercy on him, so long as he prays.',
    'Peace be upon you, and the mercy of God.',
    'Blessed and exalted are You, our Lord.',
    'We asked God to have mercy on him.',
    'Say: God bless him.',
  ];
  for (const text of spoken) assert.equal(withSymbols(text, 'اللهم ارحمه تباركت وتعاليت'), text);
  assert.equal(withSymbols('Do not rejoice, lest God have mercy on him.', ''), 'Do not rejoice, lest God have mercy on him.');
  const host = 'Is there not a man who will host him tonight, may God have mercy on him?';
  assert.equal(withSymbols(host, 'ألا رجل يضيفه الليلة يرحمه الله'), host);
});

test('titles, reports and notes are all given with symbols', () => {
  const given = {
    chapter_en: 'The merits of ʿUmar (may God be pleased with him)', chapter_ar: 'فضائل عمر رضي الله عنه',
    book_en: '', editorial_note_en: 'It is of ʿAlī (may God be pleased with him).',
    matn_en: 'ʿUmar, may God be pleased with him, said: Yes.', full_text_en: 'Sufyān narrated to us: ʿUmar, may God be pleased with him, said: Yes.',
  };
  const [section] = sectionsOf([row(given)], TEXT).sections;
  assert.equal(section.en, 'The merits of ʿUmar ﵁');
  assert.equal(section.records[0].parts[1].en, 'ʿUmar ﵁ said: Yes.');
  assert.equal(section.records[0].notes[0].en, 'It is of ʿAlī ﵁.');
});

import { reviewedParts } from '../../../scripts/hadith/lib/reviewed-segments.mjs';

test('reviewed ordered segments preserve intervening glosses and appended chains independently of flat fields', () => {
  const given = row({
    full_text_ar: 'حدثنا زيد شرح ثم قال عمرو نعم وتابعه بكر',
    full_text_en: 'Zayd narrated. A gloss. Then Amr said: Yes. Bakr corroborated it.',
    isnad_ar: '', isnad_en: '', matn_ar: '', matn_en: '',
  });
  const seg = (n, role, projection, ar, en) => ({ id: '1', segment_id: '1:' + n, segment_order: String(n), role, projection, ar, en });
  const segments = [
    seg(1, 'isnad', 'isnad', 'حدثنا زيد', 'Zayd narrated.'),
    seg(2, 'transmitter_exegesis', 'commentary', 'شرح', 'A gloss.'),
    seg(3, 'isnad_continuation', 'isnad', 'ثم قال عمرو', 'Then Amr said:'),
    seg(4, 'matn', 'matn', 'نعم', 'Yes.'),
    seg(5, 'corroborating_isnad', 'commentary', 'وتابعه بكر', 'Bakr corroborated it.'),
  ];
  const ordered = reviewedParts([given], segments);
  const { sections, warnings } = sectionsOf([given], TEXT, ordered);
  assert.deepEqual(sections[0].records[0].parts.map(p => p.type), ['isnad','remark','isnad','matn','isnad']);
  assert.equal(sections[0].records[0].parts.map(p => p.ar).join(' '), given.full_text_ar);
  assert.equal(sections[0].records[0].parts.map(p => p.en).join(' '), given.full_text_en);
  assert.deepEqual(warnings.whole, []);
  assert.throws(() => reviewedParts([given], segments.slice(1)), /noncontiguous/);
  assert.throws(() => reviewedParts([given], segments.map((s,i) => i === 3 ? {...s,en:'No.'} : s)), /lossless en/);
});

test('an Arabic honorific does not consume the first letter of the following report', () => {
  const given = row({isnad_ar:'عن علي رضي الله عنه',matn_ar:'مثله',full_text_ar:'عن علي رضي الله عنه مثله',isnad_en:'From Ali.',matn_en:'The like of it.',full_text_en:'From Ali. The like of it.'});
  const {parts,whole}=pairedParts(given);
  assert.equal(whole,false);
  assert.equal(parts[0].ar,'عن علي رضي الله عنه');
  assert.equal(parts[1].ar,'مثله');
});
test('independent source splits retain both complete languages when the flat fields do not align', () => {
  const given = row({isnad_ar:'حدثنا زيد',full_text_ar:'حدثنا زيد قال نعم',matn_ar:'قال نعم',isnad_en:'Zayd narrated to us:',matn_en:'A different translation.',full_text_en:'Zayd narrated to us: He said yes.'});
  const {sections,warnings}=sectionsOf([given],{...TEXT,recoverChains:true});
  const record=sections[0].records[0];
  assert.ok(record.independentSegments);
  assert.equal(record.parts.filter(p=>p.ar).map(p=>p.ar).join(' '),given.full_text_ar);
  assert.equal(record.parts.filter(p=>p.en).map(p=>p.en).join(' '),given.full_text_en);
  assert.ok(record.parts.some(p=>p.type==='isnad'&&p.ar&&p.en));
  assert.deepEqual(warnings.whole,[]);
});
