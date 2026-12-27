/* Builds src/data/quran/qiraat/<surah>.json, the readings behind the Qira'at
   Atlas, from a folder of per-surah catalogs of Ibn al-Jazarī's al-Nashr.

     node scripts/quran/build-qiraat-data.mjs <catalog folder> <al-Nashr JSON>

   <catalog folder>  "NN - Name - Readings Catalog.html" for the 114 surahs and
                     "Catalog Data/tanzil-simple-1.1.txt"
   <al-Nashr JSON>   the electronic text (Shamela 22642), used to check citations
                     and excerpts against the pages of the al-Ḍabbāʿ edition

   Only the facts are taken: the form, who reads it, the page and the quotation.
   The readings are regrouped by the word they stand for, the attributions are
   read again into the twenty transmitters, and the transliteration is made
   here. The build stops on anything it cannot read.

   The catalogs list a word that recurs only where al-Nashr first treats it, and
   leave out some words it settles in the chapters before the surahs. Those are
   in lib/qiraat-supplement.json, read from al-Nashr word by word: `who` is the
   notation of qiraat-attributions.mjs, and a citation whose page in al-Jakanī's
   edition is not known has `j: null`. `notes` are remarks on words that the
   catalogs do have. Where a catalog names the wrong readers or form, the entry is
   put right in lib/qiraat-corrections.mjs, with the evidence.

   The English and the skeletal text are written by hand, in
   src/data/quran/qiraat-english/ and src/data/quran/qiraat-rasm.json, and are
   not touched here. Each entry names the forms it was written for, so a word
   whose forms change or move fails test:lib until its entry is updated. */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';
import { SLOTS } from '../../src/data/quran/qiraat-readers.ts';
import { htmlText } from '../../src/lib/html-text.mjs';
import { printedPages } from '../../src/lib/qiraat-citations.ts';
import { difference, mapWords, placeInVerse, words } from './lib/qiraat-align.mjs';
import { correct } from './lib/qiraat-corrections.mjs';
import { tidyWording, wordNote, NOTE_FIXES, FORM_FIXES } from './lib/qiraat-wording.mjs';
import { transliterate } from './lib/qiraat-translit.mjs';
import { resolveWitnesses } from './lib/qiraat-witnesses.mjs';
import { readSimpleText } from './lib/simple-text.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT = join(ROOT, 'src/data/quran/qiraat');
const supplement = JSON.parse(readFileSync(join(ROOT, 'scripts/quran/lib/qiraat-supplement.json'), 'utf8'));
const [catalogDir, nashrFile] = process.argv.slice(2);
if (!catalogDir || !nashrFile) throw new Error('Usage: node scripts/quran/build-qiraat-data.mjs <catalog folder> <al-Nashr JSON>');

/* --- reading the catalog ------------------------------------------------- */

const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value ?? '';
const hasClass = (node, name) => attr(node, 'class').split(/\s+/).includes(name);
const textOf = (node) => (node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(textOf).join(''));
function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}
const find = (node, test) => { for (const n of walk(node)) if (test(n)) return n; return null; };
const clean = (text) => text.replace(/\s+/g, ' ').trim();

/** The verse as printed on an entry: the text between its highlighted forms. */
function splitAtMarks(node) {
  const parts = [''];
  for (const child of node.childNodes) {
    if (child.nodeName === 'mark') parts.push(clean(textOf(child)), '');
    else parts[parts.length - 1] += textOf(child);
  }
  return parts;
}

function readEntry(article) {
  const part = (name) => find(article, (n) => n.attrs && hasClass(n, name));
  const [, surah, verse] = clean(textOf(part('ref'))).match(/^(\d+):(\d+)$/);
  const cite = clean(textOf(part('citation')));
  return {
    id: attr(article, 'id'),
    surah: Number(surah),
    verse: Number(verse),
    label: clean(textOf(find(article, (n) => n.nodeName === 'b'))),
    parts: splitAtMarks(part('verse-text')),
    note: clean(part('nt') ? textOf(part('nt')) : ''),
    attribution: clean(textOf(part('attribution'))),
    quote: clean(textOf(part('evidence'))),
    cite: {
      j: cite.match(/\bJ ([\d:–, ]+\d)/)?.[1] ?? null,
      d: cite.match(/\bD ([\d:–, ]+\d)/)?.[1] ?? null,
    },
  };
}

function readCatalog() {
  const files = readdirSync(catalogDir).filter((name) => /^\d+ - .+ - Readings Catalog\.html$/.test(name));
  if (files.length !== 114) throw new Error(`Expected 114 surah catalogs, found ${files.length}.`);
  return files.flatMap((name) => {
    const tree = parse(readFileSync(join(catalogDir, name), 'utf8'));
    return [...walk(tree)].filter((n) => n.nodeName === 'article' && hasClass(n, 'entry')).map(readEntry).flatMap(correct);
  });
}

/** The words the catalogs leave out, in the shape of catalog entries that are already placed. */
function readSupplement() {
  return supplement.groups.flatMap(({ cite, quote = '', readings, words: places }) => Object.entries(places).flatMap(([key, place]) => {
    const [surah, verse, word] = key.split(':').map(Number);
    if (place.forms.length !== readings.length) throw new Error(`Qira'at supplement ${key}: ${place.forms.length} forms for ${readings.length} readings.`);
    return readings.map(({ who, by, note = '' }, i) => ({
      id: `NS-${key.replaceAll(':', '-')}-${'abcdefgh'[i]}`, supplied: true,
      surah, verse, at: [word, word], form: place.forms[i], latin: place.latin?.[i], wordNote: place.note,
      note, attribution: by, notation: who, quote, cite,
    }));
  }));
}

/* --- the texts ------------------------------------------------------------ */

const lettersOnly = (text) => htmlText(text).replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/ء/g, '').replace(/ة/g, 'ه').replace(/[^\u0621-\u064a]+/g, '');

function readNashr() {
  const book = JSON.parse(readFileSync(nashrFile, 'utf8'));
  return new Map(book.volumes.flatMap(({ pages }) => pages.map((page) => [
    `${page.volume_number}:${page.page_number}`, lettersOnly(page.text),
  ])));
}

/** Match each retained stretch against the cited pages, ignoring orthography. */
function checkedQuote(entry, nashr) {
  const cited = printedPages(entry.cite.d).map(({ volume, first, last }) => {
    const texts = [];
    for (let page = first; page <= last; page += 1) {
      const key = `${volume}:${page}`;
      const text = nashr.get(key);
      if (text === undefined) throw new Error(`Qira'at ${entry.id}: al-Nashr page ${key} is missing.`);
      texts.push(text);
    }
    return texts.join('');
  });
  const stretches = entry.quote.split(/…|\.\.\.|[﴾﴿[\]]/).map(lettersOnly).filter(Boolean);
  if (stretches.some((text) => text.length >= 6) &&
      stretches.every((stretch) => cited.some((text) => text.includes(stretch)))) return entry.quote;
  if (entry.supplied && entry.quote) {
    throw new Error(`Qira'at ${entry.id}: cannot match the supplied quotation at al-Nashr ${entry.cite.d}.`);
  }
}

/* --- placing and grouping ------------------------------------------------- */

/** Entries that print two forms name the one they are about in their label. */
const SECOND_FORM = /^(naḍrat|raqabah)/;

function place(entry, simple, uthmani) {
  const { parts, label } = entry;
  const at = parts.length > 3 && SECOND_FORM.test(label) ? 3 : 1;
  const form = parts[at];
  const inVerse = placeInVerse({ before: parts.slice(0, at).join(' '), after: parts.slice(at + 1).join(' ') }, simple);
  const locus = label.match(/^Locus (\d+)(?:-(\d+))?$/);
  const off = ([from, to]) => difference(form, simple.slice(from - 1, to).join(''));
  if (locus) {
    const map = mapWords(uthmani, simple);
    const counted = [map[locus[1] - 1][0], map[(locus[2] ?? locus[1]) - 1][1]];
    if (!inVerse || off(counted) <= off(inVerse)) return { form, at: counted };
  }
  if (!inVerse) throw new Error(`Qira'at ${entry.id}: cannot place "${form}" in ${entry.surah}:${entry.verse}.`);
  return { form, at: inVerse };
}

const EXTENT_MARK = { all: '#', some: '~', isolated: '?', wasl: '>', waqf: '|', ibtida: '^' };
const encode = (witnesses) => SLOTS.map((slot) => {
  const witness = witnesses.find((w) => w.slot === slot.id);
  return witness ? EXTENT_MARK[witness.extent] : '.';
}).join('');

/** How well attested a reading is: by one of the seven, only by the three, or only as an isolated report. */
function tierOf(witnesses) {
  const held = witnesses.filter((w) => w.extent !== 'isolated');
  if (!held.length) return 'isolated';
  return held.some((w) => SLOTS.find((slot) => slot.id === w.slot).reader.tier === 'seven') ? 'seven' : 'ten';
}

/* The two texts differ in small spellings: the dagger alif, the sukūn, and the
   doubling that only marks assimilation from the word before. */
const plainForm = (text) => text.normalize('NFC').replace(/[\s\u0640\u0652\u0670]/g, '').replace(/^(.[\u064b-\u0650]?)\u0651/, '$1');

/** Which reading the printed text has: the form Ḥafṣ holds that matches it, a check on both the placing and the attribution.
    At Q 18:38 the text keeps an alif that Ḥafṣ sounds only in pause, so there his own form counts. */
function printedReading(readings, base) {
  const hafs = SLOTS.findIndex((slot) => slot.id === 'hafs');
  const his = readings.filter((reading) => !'.?'.includes(reading.who[hafs]));
  const printed = his.find((reading) => plainForm(reading.form) === plainForm(base)) ?? his.find((reading) => reading.who[hafs] === '#');
  if (!printed) throw new Error(`Qira'at ${readings[0].id}: Ḥafṣ is not among the witnesses of the printed form ${base}.`);
  return readings.indexOf(printed);
}

function buildWord(at, entries, simple, nashr) {
  const resolved = resolveWitnesses(entries);
  const readings = entries.map((entry) => {
    const quote = checkedQuote(entry, nashr);
    const { wording, witnesses, outside } = resolved.get(entry.id);
    const form = FORM_FIXES[entry.id] ?? FORM_FIXES[entry.form] ?? entry.form;
    const note = NOTE_FIXES[entry.note] ?? (/^(Variant inserted|Recorded form)/.test(entry.note) ? '' : entry.note);
    return {
      id: entry.id,
      tier: tierOf(witnesses),
      form,
      latin: entry.latin ?? form.split(' ').map((word) => transliterate(word)).join(' '),
      who: encode(witnesses),
      ...(outside.length ? { outside } : {}),
      by: tidyWording(wording),
      ...(note ? { note } : {}),
      cite: entry.cite,
      ...(quote ? { quote } : {}),
    };
  });
  const base = simple.slice(at[0] - 1, at[1]).join(' ');
  const ref = `${entries[0].surah}:${entries[0].verse}`;
  const note = entries[0].wordNote ?? supplement.notes[`${ref}:${at[0]}`] ?? wordNote(ref, readings);
  return { at, printed: printedReading(readings, base), ...(note ? { note } : {}), readings };
}

/** JSON with one reading to a line, so a changed reading is a one-line diff. */
function print(surah, verses) {
  const word = ({ readings, ...rest }) => `${JSON.stringify(rest).slice(0, -1)},"readings":[\n${readings.map((reading) => JSON.stringify(reading)).join(',\n')}]}`;
  const verse = ({ words: places, ...rest }) => `${JSON.stringify(rest).slice(0, -1)},"words":[\n${places.map(word).join(',\n')}]}`;
  return `{"surah":${surah},"verses":[\n${verses.map(verse).join(',\n')}]}\n`;
}

/* --- the build ------------------------------------------------------------ */

const entries = [...readCatalog(), ...readSupplement()];
const simpleText = readSimpleText(catalogDir);
const uthmaniText = JSON.parse(readFileSync(join(ROOT, 'src/data/quran/quran-verses.json'), 'utf8'));
const nashr = readNashr();

const surahs = new Map();
for (const entry of entries) {
  const ref = `${entry.surah}:${entry.verse}`;
  const simple = words(simpleText.get(ref));
  const placed = entry.supplied ? entry : { ...place(entry, simple, words(uthmaniText[ref]?.ar ?? '')), ...entry };
  const verses = surahs.get(entry.surah) ?? surahs.set(entry.surah, new Map()).get(entry.surah);
  const verse = verses.get(entry.verse) ?? verses.set(entry.verse, { simple, words: new Map() }).get(entry.verse);
  const key = placed.at.join('-');
  if (entry.supplied && verse.words.has(key) && !verse.words.get(key)[0].supplied) throw new Error(`Qira'at ${entry.id}: the catalog already has this word.`);
  verse.words.set(key, [...(verse.words.get(key) ?? []), placed]);
}

mkdirSync(OUT, { recursive: true });
const tally = { words: 0, readings: 0, quoted: 0, seven: 0, ten: 0, isolated: 0 };
for (const [surah, verses] of [...surahs].sort(([a], [b]) => a - b)) {
  const built = [...verses].sort(([a], [b]) => a - b).map(([v, verse]) => {
    const places = [...verse.words.values()].map((group) => buildWord(group[0].at, group, verse.simple, nashr)).sort((a, b) => a.at[0] - b.at[0]);
    places.forEach((place, i) => {
      if (i && place.at[0] <= places[i - 1].at[1]) throw new Error(`Qira'at ${surah}:${v}: words ${places[i - 1].at} and ${place.at} overlap.`);
      if (place.readings.length < 2) throw new Error(`Qira'at ${surah}:${v}: word ${place.at} has one reading.`);
    });
    return { v, text: verse.simple.join(' '), words: places };
  });
  for (const reading of built.flatMap((verse) => verse.words.flatMap((word) => { tally.words += 1; return word.readings; }))) {
    tally.readings += 1;
    tally[reading.tier] += 1;
    if (reading.quote) tally.quoted += 1;
  }
  writeFileSync(join(OUT, `${surah}.json`), print(surah, built));
}
console.log(`Qira'at: ${surahs.size} surahs, ${tally.words} words, ${tally.readings} readings (${tally.seven} among the seven, ${tally.ten} only among the three, ${tally.isolated} isolated); ${tally.quoted} excerpts matched against their cited pages in al-Nashr.`);
