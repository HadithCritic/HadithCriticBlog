/* Turns the catalog's working vocabulary into the wording the Atlas prints. */
import { SLOTS } from '../../../src/data/quran/qiraat-readers.ts';

const REPLACE = [
  [/\b(?:All )?(?:remaining|other)(?: principal)? readers(?:\/routes\/states|\/routes and states|\/routes|\/states| and routes| and states)?\b/gi, (match, at) => (at ? 'remaining readers' : 'Remaining readers')],
  [/^Remaining routes\b/, 'Remaining readers'],
  [/ after excluding [^;]*(?=;|$)/, ''],
  [/^(Remaining readers) (?:excluding|except) [^;()]*(?=;|$)/, '$1'],
  [/Abū Bakr \(Shuʿba\)/g, 'Shuʿba'],
  [/(^|; |from |except |of )Abū Bakr(?= via|;|$| \(| including)/g, '$1Shuʿba'],
  [/Khalaf \(tenth(?: reader)?\)/g, 'Khalaf al-ʿĀshir'],
  [/(^|; |, |and )Khalaf(?=;|$| \()/g, '$1Khalaf al-ʿĀshir'],
  [/ʿĪsā ibn Wardān|ʿĪsā(?= via)/g, 'Ibn Wardān'],
  [/ibn (?=[A-ZʿḤṢṬḌẒĀĪŪ])/g, 'b. '],
  [/ → /g, ' from '],
  [/\bat pause only\b|\bin pause only\b|\bin pause\b/g, 'when pausing'],
  [/\b(?:connection and pause|both connection and pause)\b/g, 'both states'],
  [/ both states/g, (match, at, all) => (all.slice(0, at).endsWith(' in') ? match : ' in both states')],
  [/ outside (?:the )?(al-Hāshimī|Ibn Mahrān route from Ibn Shabīb)/g, ', except via $1'],
  [/\bIbn Mahrān route from\b/g, 'Ibn Mahrān from'],
  [/\broutes, via\b/g, 'routes via'],
  [/\s+/g, ' '],
];

export function tidyWording(wording) {
  const tidy = REPLACE.reduce((text, [pattern, to]) => text.replace(pattern, to), wording).trim().replace(/\.$/, '');
  return tidy.replace(/^[a-zāīū](?=[^-])/, (letter) => letter.toUpperCase()).replace(/^al-/, 'Al-');
}

/* Forms the catalog misprints, by entry: two words run together at 7:98, and at
   3:45 the masculine "you" of 3:39 where the angels address Mary. */
export const FORM_FIXES = { 'أَوْأَمِنَ': 'أَوْ أَمِنَ', 'NJ-03418': 'يَبْشُرُكِ', 'NJ-03419': 'يُبَشِّرُكِ' };

/* Notes that point at the catalog's own layout. */
export const NOTE_FIXES = {
  'Correlated pair with the next card: passive verb with nominative naḍratu.': 'Passive verb, read with nominative naḍratu later in the verse.',
  'Correlated pair: active verb with accusative naḍrata.': 'Active verb, read with accusative naḍrata later in the verse.',
  'Nominative lāghiya goes with the passive verb on the previous cards; the Arabic here changes only the noun, and the English shows the pairing.': 'Nominative, read with the passive verb.',
  'An isolated transmission that the source sets against the others.': 'An isolated transmission that al-Nashr sets against the others.',
  'Another noun form, ʾilaf (“familiarity”). A report the source records and rejects.': 'Another noun form, ilaf (“familiarity”). Al-Nashr records the report and rejects it.',
  'A different noun, ʾilf (“familiarity, habit”). An isolated transmission that the source sets against the others.': 'A different noun, ilf (“familiarity, habit”). Al-Nashr sets this isolated transmission against the others.',
  'Meaning unchanged; hamza without the following yāʾ (ʾilāf).': 'Meaning unchanged; hamza without the following yāʾ (ilāf).',
};

/* Verses where a transmitter's remaining routes blend one vowel into another
   (ishmām); in every other such case they shorten the vowel (ikhtilās). */
const VOWEL_BLEND = new Set(['2:34', '7:11', '17:61', '18:50', '20:116']);
/* Khalaf is also the tenth reader, and al-Dūrī transmits from two readers. */
const SHARED_NAMES = new Set(['khalaf-hamza', 'duri-amr', 'duri-kisai']);
const nameOf = (slot) => (SHARED_NAMES.has(slot.id) ? `${slot.name} from ${slot.reader.name}` : slot.name);
const names = (slots) => {
  const byReader = new Map();
  for (const slot of slots) byReader.set(slot.reader, [...(byReader.get(slot.reader) ?? []), slot]);
  /* The shortened vowel is reported from both of Abū ʿAmr's transmitters, even where one of them also reads the full vowel. */
  const list = [...byReader].flatMap(([reader, own]) => (reader.id === 'abu-amr' || own.length === reader.transmitters.length ? [reader.name] : own.map(nameOf)));
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0];
};

/** What the forms of a word cannot show: pronunciations that have no spelling of their own. */
export function wordNote(ref, readings) {
  if (readings.some((reading) => reading.id === 'NJ-01931')) return 'The readings differ in connection only: in pause every reader keeps the alif.';
  const marks = SLOTS.map((slot, i) => ({ slot, held: readings.map((reading) => reading.who[i]).filter((mark) => mark !== '.') }));
  const missing = marks.filter(({ held }) => !held.length || (held.length === 1 && held[0] === '~')).map(({ slot }) => slot);
  if (!missing.length || ref === '27:36') return '';
  const who = names(missing);
  const verb = (one, many) => (/ and /.test(who) ? many : one);
  if (missing.some((slot) => slot.reader.id === 'hamza')) return `By routes not shown here ${who} ${verb('blends', 'blend')} the ṣād with a z sound (ishmām), which has no spelling of its own.`;
  if (VOWEL_BLEND.has(ref)) return `By other routes ${who} ${verb('rounds', 'round')} the kasra toward a ḍamma (ishmām), which has no spelling of its own.`;
  return `By other routes ${who} ${verb('shortens', 'shorten')} the vowel (ikhtilās), which has no spelling of its own.`;
}
