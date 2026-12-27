/**
 * Turn the rows of a reviewed file into the sections and records a reading
 * page prints. Only what a reader needs is kept: review logs, file names and
 * other working columns stay in the source folder.
 */
import { withSymbols } from './honorifics.mjs';
import { clean, pairedParts } from './segments.mjs';
import { recoverFlatParts } from './flat-recovery.mjs';

/* What each kind of row is. A type that is not listed stops the import, so a
   new one is looked at before it is published. */
const KINDS = {
  report: ['report', 'numbered_report', 'unnumbered_report', 'numbered_item', 'narration_or_transmitted_account', 'hadith',
    'alternate_route', 'abridged_parallel_route', 'companion_report_with_embedded_parallel', 'alternative_exegetical_report',
    'transmitted_poem', 'numbered_chain_without_matn', 'numbered_source_statement_without_new_chain', 'chain_only',
    'documentary_report', 'abbreviated_report', 'report_with_postposed_isnad', 'digital_supplement', 'biographical_report',
    'Entry', 'reading_unit', 'tradition_or_legal_ruling', 'narration', 'transmission_only', 'numbered_source_report',
    'numbered_report_or_continuation', 'unnumbered_source_supplement', 'critical_report', 'compound_report', 'additional_report',
    'additional_report_without_named_chain', 'additional_route', 'numbered_print_report_split_from_joined_unit',
    'numbered_print_report_recovered_from_joined_unit', 'incomplete_isnad_fragment', 'dependent_report', 'balagh',
    'attached_transmission', 'lacuna_fragment', 'digital_unnumbered_unit', 'print_only_report',
    'chain_and_compiler_qualification_without_new_matn', 'alternate_edition_witness_in_base_sequence', 'source_chain_only',
    'postposed_chain', 'citation_with_unrepeated_matn', 'unnumbered_biographical_report', 'unnumbered_corroboration',
    'unnumbered_alternate_route', 'fragmentary_report', 'historical_notice', 'numbered_variant', 'unnumbered_source_unit',
    'transmitted_report', 'chain_fragment', 'separate_written_authority', 'compound_supplication_and_fragments'],
  continued: ['report_continuation', 'unnumbered_continuation', 'reported_continuation', 'chain_continuation', 'continuation',
    'matn_continuation', 'matn_continuation_and_transmitter_commentary', 'matn_continuation_and_narrator_comment',
    'matn_continuation_and_gloss', 'continuation_and_compiler_commentary', 'attached_continuation', 'transmission_continuation',
    'parallel_route_continuation'],
  remark: ['compiler_comment_and_athar', 'numbered_compiler_observation', 'unnumbered_transmission_or_comment',
    'legal_discussion_or_attribution', 'compiler_commentary', 'author_commentary', 'unnumbered_text',
    'unchained_statement_or_continuation', 'documentary_text', 'transitional_fragment', 'compiler_question_or_observation',
    'authorial_follow_up', 'compiler_note', 'reported_juristic_opinion', 'unnumbered_teacher_commentary_and_report',
    'unnumbered_narrator_comment', 'transmitter_commentary', 'contextual_note', 'commentary_or_variant_notice',
    'compiler_commentary_source_continuation', 'compiler_commentary_continuation', 'print_only_compiler_commentary',
    'compiler_or_authorial_text', 'provenance_statement_continuation', 'compiler_prose'],
  prose: ['authorial_page', 'letter_opening'],
  frame: ['transmission_preface', 'copyist_colophon', 'recension_title', 'recension_frame', 'book_transmission_frame',
    'opening_formula', 'opening_benediction', 'book_recension_transmission_frame', 'book_transmission',
    'transmission_title_page', 'transmission_context', 'colophon', 'opening_front_matter', 'source_context',
    'book_transmission_fragment', 'print_opening', 'print_book_opening', 'print_volume_opening', 'print_volume_colophon',
    'print_work_colophon', 'print_only_colophon', 'opening_transmission', 'opening_text', 'manuscript_or_editorial_colophon',
    'fascicle_title_leaf', 'fascicle_invocation', 'fascicle_colophon', 'manuscript_colophon', 'manuscript_location_note',
    'manuscript_fascicle_title', 'manuscript_opening_formula', 'recension_colophon', 'recension_transmission_frame'],
  heading: ['heading', 'chapter_heading', 'part_heading', 'source_heading', 'book_heading', 'book_title', 'heading_fragment',
    'print_only_heading', 'print_section_title'],
  /* The digital library's catalogue cards and layout marks, a report it holds
     twice, and numbers whose report the edition leaves out. */
  skip: ['front_matter', 'edition_apparatus', 'volume_metadata', 'digital_catalogue_card', 'digital_paratext', 'digital_duplicate',
    'index_or_omission_marker', 'end_marker', 'edition_note_only_numbered_slot'],
};
const KIND_OF = new Map(Object.entries(KINDS).flatMap(([kind, types]) => types.map((type) => [type, kind])));

export function kindOf(type) {
  const kind = KIND_OF.get(type);
  if (!kind) throw new Error(`Unknown record type "${type}". Add it to KINDS in scripts/hadith/lib/records.mjs.`);
  return kind;
}

/* Notes about how the file was made, not about the text. */
const WORKING_NOTE = /No independent Arabic matn|digital label|full-text fields|copied for filtering|PART-2|outside the Firy|^Number as printed|no words copied|does not silently expand|^The abbreviated Ibn ʿAbbās formula|same printed number as \d|source row|uploaded|supplied|silently|(?:^|[.;] )do not\b|paratext|Markdown|Restored|Removed|unmatched bracket|\b(?:retain|preserve) the\b/i;

function noteText(value) {
  return clean(value)
    .replace(/\b[a-z]+ \[translation \d+\] — /g, '')
    .replace(/ \(ordinal \d+\)/g, '')
    .replace(/^\[(?:Digital collation note|Shamela digital editor)[^\]]*\]\s/, '')
    .replace(/\brow(s?) (?=\d)/g, (_, many) => (many ? 'nos. ' : 'no. '))
    .replace(/; the earlier text is not silently duplicated\.?$/, '.')
    .replace(/, not a silent substitution in the reading text\.?$/, '.');
}

/** `kept` names the notes a text is published with; library.json leaves some out. */
export function notesOf(row, kept = ['edition', 'translator']) {
  const edition = { by: 'edition', en: noteText(row.editorial_note_en), ar: clean(row.editorial_note_ar) };
  const translator = [row.translator_notes, row.english_display_note]
    .map(noteText)
    .filter((note) => note && !WORKING_NOTE.test(note) && note !== edition.en)
    .map((en) => ({ by: 'translator', en }));
  const notes = [...(edition.en || edition.ar ? [edition] : []), ...translator].filter((note) => kept.includes(note.by));
  return notes.map((note) => Object.fromEntries(Object.entries(note).filter(([, value]) => value)));
}

/* A speaker is named only where the file gives a name; its other entries in
   this column describe the remark ("transmitter remarks", "colophon"). */
const NOT_A_NAME = /csv|source|remark|gloss|note|comment|frame|colophon|title page|edition|supplication|observation|material|reference|route|variant|un(?:identified|attributed|named|numbered|specified|guaranteed)|anonymous|compil|explicit|discuss|attached|scribe|judge|shaykh|narrator|transmi|report|voice|description|poetry|statement|definition|unassigned|attribution|marker|exchange|referral|comparison|only|recensent|speaker|questioner|identified|hearers|one of|father of|[_→“]|^see |[’']s(?: |$)/i;

const PRONOUN = /^(?:he|she|they)$/i;
/* "Sufyān quoting Mujāhid" speaks as Sufyān. */
const DOING = / (?:quot|cit|ask|question|speak|recount|demonstrat|illustrat|explain|relay)(?:s|es|ing)\b.*| on (?:other|contested) .*/;

/** A name without its accents and hamzas, as other copies spell it. */
const plainName = (name) => clean(name).normalize('NFD').replace(/[\p{M}ʿʾ'‘’]/gu, '').toLowerCase();

export function speakerOf(attribution, compiler) {
  if (/\bcompiler\b/.test(attribution ?? '') || plainName(attribution).includes(plainName(compiler))) return compiler;
  const name = clean(attribution).split(/[;,(:]/)[0].trim().replace(/ said$/, '').replace(DOING, '').replace(/^Al-/, 'al-');
  if (PRONOUN.test(name)) return null;
  const words = name.split(' ').length;
  return name && words <= 7 && !NOT_A_NAME.test(name) ? name : null;
}

const CHAPTER_WORDS = /^(?:In the name of God, the Most Compassionate, the Most Merciful\. )?\[?(?:Chapter|Book|Bāb)(?:: | on(?: |\] )|:?\] |\s*$)/;
const HEADING_NUMBER = /^(?:\d+ ?[-–—] |\( ?\.+ ?\) ?\.? ?|\(\d+\) ?)+/;

export function headingOf(value, language) {
  const text = clean(value).replace(/\s+/g, ' ').replace(HEADING_NUMBER, '').replace(/^Sunan [^—]{3,20} — | \(editorial navigation only\)$/g, '');
  if (language === 'ar') return text.replace(/\s*\.$/, '');
  const chapter = text.replace(CHAPTER_WORDS, '').trim();
  /* A title wholly in brackets, the editor's own, keeps both of them. */
  const bare = chapter !== text && /^\[[^\]]*: /.test(text) && chapter.endsWith(']') ? `[${chapter}` : chapter;
  const title = bare.replace(/([^.])\.$/, '$1');
  return title ? title.replace(/^\[?\p{L}/u, (first) => first.toUpperCase()) : 'Untitled chapter';
}

const lettersOf = (text) => clean(text).replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();

/** Whether a heading says no more than the title it stands under, or only "Chapter". */
function saysTitle(heading, titles) {
  const text = lettersOf(headingOf(heading, 'ar'));
  if (text === '' || /^[\u064B-\u0652باب]{3,6}$/.test(text)) return true;
  return titles.some((title) => {
    const own = lettersOf(title);
    return own.includes(text) || (own && text.includes(own) && text.length - own.length <= 8);
  });
}

/** The number its edition gives a record. One used twice is marked "bis" (Arabic mīm, for mukarrar). */
function numberOf(row) {
  const number = clean(row.hadith_no)
    .replace(/\s*\[[^\]]*\]$/, '')
    .replace(/ \((?!m\)|ز\))[^)]*\)$/, '')
    .replace(/(\d) ?\/?(?:م(?:كرر)?|\(m\))(?!\p{L})/gu, '$1 bis');
  return number && number !== '—' ? number : null;
}

const pageOf = (value) => (value === 'None' ? '' : clean(value));

function pagesOf(row) {
  const start = pageOf(row.page_start);
  const end = pageOf(row.page_end);
  if (!start) return null;
  return end && end !== start ? `${start}-${end}` : start;
}

function recordOf(row, { compiler, volumes, notes, named, reviewed, recover }) {
  const fallback = reviewed ? {parts: reviewed, whole: false, independent: reviewed.some(p=>!p.ar||!p.en)} : pairedParts(row);
  const chosen = !reviewed && recover && fallback.whole && kindOf(row.record_type) === 'report'
    ? recoverFlatParts(row, fallback) ?? fallback : fallback;
  const { parts: paired, whole, independent, uncertain } = chosen;
  const parts = reviewed || independent ? paired : withoutLoneChapter(paired);
  /* A heading that is printed as a record frames the ones after it. */
  const kind = kindOf(row.record_type) === 'heading' ? 'frame' : kindOf(row.record_type);
  const speaker = named ? speakerOf(row.commentary_attribution, compiler) : null;
  /* The one attribution belongs to the compiler's column only where the other is empty. */
  const inColumn = clean(row.commentary_en) ? compiler : speaker ?? compiler;
  const byCompiler = named ? { by: inColumn } : {};
  const compact = {
    id: row.id,
    n: numberOf(row),
    kind,
    vol: volumes > 1 ? clean(row.volume) : null,
    page: pagesOf(row),
    ...(independent ? { independentSegments: true } : {}),
    parts: parts.map((part) => {
      /* Prose is one text; its chain and wording are not told apart. */
      if (kind === 'prose' || kind === 'frame') return { ...part, type: 'text' };
      if (reviewed || independent) return part; // Ordered source roles supersede flat, often conflated speaker fields.
      if (part.type === 'compiler') return { type: 'remark', ...byCompiler, ar: part.ar, en: part.en };
      if (part.type === 'remark') return speaker ? { type: 'remark', by: speaker, ar: part.ar, en: part.en } : part;
      return part;
    }),
    notes: notesOf(row, notes),
  };
  if (!compact.notes.length) delete compact.notes;
  return { record: Object.fromEntries(Object.entries(compact).filter(([, value]) => value != null)), whole, uncertain };
}

/* The word "Chapter" alone, printed where an untitled chapter begins, which some
   files leave at the end of the report before it. */
const LONE_CHAPTER = {
  ar: /(?:^|(?<=[.؟!»"”)]))\s*(?:\(\d+\)\s*)?ب[\u064B-\u0652]*ا[\u064B-\u0652]*ب[\u064B-\u0652]*\s*$/u,
  en: /(?:^|(?<=[.?!”’)]))\s*(?:\(\d+\)\s*)?Chapter\.?\s*$/,
};

export function withoutLoneChapter(parts) {
  const last = parts.at(-1);
  if (!last || !LONE_CHAPTER.ar.test(last.ar) || !LONE_CHAPTER.en.test(last.en)) return parts;
  const ar = last.ar.replace(LONE_CHAPTER.ar, '');
  const en = last.en.replace(LONE_CHAPTER.en, '');
  return ar ? [...parts.slice(0, -1), { ...last, ar, en }] : parts.slice(0, -1);
}

/** A chain given in every row but in no text is the copy's own transmission. */
function sharedChain(rows) {
  const letters = (text) => clean(text).replace(/[^\p{L}\p{N}]+/gu, '');
  const [first] = rows;
  const shared = rows.length > 1 && first.isnad_ar
    && rows.every((row) => row.isnad_ar === first.isnad_ar)
    && !rows.some((row) => letters(row.full_text_ar).includes(letters(row.isnad_ar)));
  return shared ? { type: 'text', ar: clean(first.isnad_ar), en: clean(first.isnad_en) } : null;
}

/* A number in brackets that points to a footnote of the edition; the same
   inside a verse is the number of the verse. */
const FOOTNOTE_MARK = /[{﴿][^}﴾]*[}﴾]| ?\(\d{1,2}\)/g;
const withoutFootnotes = (value) => value.replace(FOOTNOTE_MARK, (found, at) => {
  if (/^[{﴿]/.test(found)) return found;
  return /\p{L}/u.test(value[at + found.length] ?? '') ? ' ' : '';
});

/* The source references and gradings a modern editor set in the text, with the
   stars and numbers that mark a supplement. Verse references stay. */
const EDITORS_MARKS = {
  ar: {
    reference: /(?:تحفة|الصحيحة|الضعيفة|الإرواء|الترغيب|الموارد|أبي داود|الجنائز|انظر الحديث|صفة الصلاة|التعليقات|هداية الرواة|ظلال الجنة|المستطاب|غاية المرام|الأدب المفرد|مقدمة مسلم)[^\[\]]*\d|(?:^|[\s،\[])[خمدتن]\s*:\s*\d/,
    grade: /^(?:صحيح|ضعيف|حسن)(?: لغيره)?$/,
    /* A reference with no bracket to open it, a gloss number, and a grading
       set bare in a text that is otherwise fully vowelled. */
    loose: /["(،]? ?(?:(?:الصحيحة|صحيح أبي داود): \d+، |[خمدتن]: \d+، )*تحفة: \d+\]|\( ?\d{5} ?\)|(?<![\p{L}\p{M}])(?:حسن|صحيح)(?: عن طلق)?(?: موقوف)?(?= قَالَ| وَ|$)/gu,
  },
  en: {
    reference: /(?:Tuhfa|Sahiha|Daifa|Irwa|Targhib|Mawarid|Bukhari ?:|Muslim ?:|Dawud ?:|Tirmidhi ?:|Nasai ?:)[^[\]]*\d|\bgrad(?:ing|ed)\b|\brated\b|\bauthenticated\b|\bsound in the edition\b|^\[(?:Sound|Fair)\b(?=[^\]]*\.\]$)|\bunexplained number\b|\bsource marker\b|^\[(?:Supplement |Editorial marker )?\d+\/?m?[.:]*\]$/i,
    grade: /\bgraded?\b|^(?:Sahih|Daif|Hasan|Authentic)\b/i,
    loose: / ?\(\d{5}\)/g,
  },
};
const withoutAccents = (text) => text.normalize('NFD').replace(/[\p{M}ʿʾ'’‘`]/gu, '');

function withoutEditorsMarks(value, language) {
  const { reference, grade, loose } = EDITORS_MARKS[language];
  return value
    .replace(/\[[^\[\]]*\]/g, (found) => (reference.test(withoutAccents(found)) ? ' ' : found))
    .replace(/(?:\d+ ?(?:م|m) ?[-–—]? ?)?\(([^()]*)\)/g, (found, inside) => (grade.test(withoutAccents(inside)) ? ' ' : found))
    .replace(loose, '')
    .replace(/ ?\* ?/g, ' ');
}

/* What the translators call "the supplied Arabic" is, to a reader, the Arabic. */
const inBrackets = (value) => value.replace(/\[[^\]]*\]/g, (note) => note
  .replace(/\b(?:uploaded|supplied) (?=(?:Arabic|text|wording|chain|source)\b)/g, ''));

const READ_COLUMN = /^(?:full_text|(?:secondary_|tertiary_)?(?:isnad|matn)|(?:compiler_)?commentary|chapter|book|section)_(?:ar|en)$/;

function readingRow(row, { footnotes, references }) {
  return Object.fromEntries(Object.entries(row).map(([column, value]) => {
    if (!value || !READ_COLUMN.test(column)) return [column, value];
    const language = column.slice(-2);
    const text = language === 'en' ? inBrackets(value) : value;
    const own = footnotes ? withoutFootnotes(text) : text;
    return [column, references ? withoutEditorsMarks(own, language) : own];
  }));
}

/** A title, passage or note with the honorifics of its English as symbols. */
const symbolic = (passage) => (passage.en ? { ...passage, en: withSymbols(passage.en, passage.ar) } : passage);

function withHonorifics(section) {
  return {
    ...symbolic(section),
    ...(section.part && { part: symbolic(section.part) }),
    records: section.records.map((record) => ({
      ...record,
      parts: record.parts.map(symbolic),
      ...(record.notes && { notes: record.notes.map(symbolic) }),
    })),
  };
}

export function sectionsOf(given, text, reviewed, manual) {
  const rows = given.map((row) => readingRow(row, text));
  const volumes = new Set(rows.map((row) => clean(row.volume)).filter(Boolean)).size;
  const shared = reviewed ? null : sharedChain(rows);
  const source = shared ? rows.map((row) => ({ ...row, isnad_ar: '', isnad_en: '' })) : rows;
  /* Some files name a book only now and then; library.json says so with "parts": false. */
  const books = text.parts !== false && new Set(rows.map((row) => row.book_en).filter(Boolean)).size > 1;
  const partOf = (row) => {
    if (row.section_en) return { en: headingOf(row.section_en, 'en'), ar: headingOf(row.section_ar, 'ar') };
    return books && row.book_en ? { en: headingOf(row.book_en, 'en'), ar: headingOf(row.book_ar, 'ar') } : null;
  };

  const sections = [];
  const warnings = { whole: [], headings: [], uncertain: [] };
  let key = null;
  for (const row of source) {
    const kind = kindOf(row.record_type);
    if (kind === 'skip') continue;
    const own = [...(text.parts === false ? [] : [row.book_no, books && row.book_en]), row.chapter_no, row.chapter_en].join('|');
    if (own !== key) {
      key = own;
      const part = partOf(row);
      sections.push({
        n: sections.length + 1,
        ...(row.chapter_en && { en: headingOf(row.chapter_en, 'en') }),
        ...(row.chapter_ar && { ar: headingOf(row.chapter_ar, 'ar') }),
        ...(part && { part }),
        records: [],
      });
    }
    const section = sections.at(-1);
    if (kind === 'heading') {
      if (saysTitle(row.full_text_ar, [section.ar, section.part?.ar, row.book_ar])) continue;
      warnings.headings.push(`${row.id}: ${clean(row.full_text_en).slice(0, 90)}`);
    }
    /* A chapter of a heading and nothing else has the heading for its text. */
    if (row.record_type === 'compiler_prose' && lettersOf(section.ar ?? '').includes(lettersOf(headingOf(row.full_text_ar, 'ar')))) {
      section.headingOnly = true;
      continue;
    }
    const manualParts = manual?.get(row.id);
    const reviewedDisplay = (reviewed?.get(row.id) ?? manualParts)?.map(part => {
      if (!text.references && !text.footnotes) return part;
      const transformed = readingRow({full_text_ar: part.ar, full_text_en: part.en}, text);
      return {...part, ar: clean(transformed.full_text_ar), en: clean(transformed.full_text_en)};
    }).filter(part => part.ar || part.en);
    if (!manualParts && reviewedDisplay?.some(part => !part.ar || !part.en)) {
      throw new Error('Reviewed display would omit one language in ' + row.id);
    }
    const { record, whole, uncertain } = recordOf(row, { compiler: text.compiler_short, volumes, notes: text.notes, named: text.speakers !== false, reviewed: reviewedDisplay, recover: text.recoverChains });
    if (whole) warnings.whole.push(row.id);
    if (uncertain && (uncertain.ar.length || uncertain.en.length)) warnings.uncertain.push({id:row.id,...uncertain});
    section.records.push(record);
  }
  /* Some files leave the next chapter's heading at the end of the text before it. */
  sections.forEach(({ records }, index) => {
    const last = records.at(-1)?.parts;
    const next = sections[index + 1];
    if (!reviewed && !records.at(-1)?.independentSegments && last?.length > 1 && last.at(-1).type === 'text' && next?.ar && saysTitle(last.at(-1).ar, [next.ar])) last.pop();
  });
  if (shared) sections[0].records.unshift({ id: 'transmission', kind: 'frame', parts: [shared] });

  const filled = sections
    .filter((section) => section.records.length > 0 || section.headingOnly)
    .map(({ headingOnly, ...section }) => section);
  /* A lone section named by the file ("The text", "The reports") has no title of its own. */
  if (filled.length === 1 && !filled[0].ar) delete filled[0].en;
  return { sections: filled.map((section, index) => ({ ...withHonorifics(section), n: index + 1 })), warnings };
}
