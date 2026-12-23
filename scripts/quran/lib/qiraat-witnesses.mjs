/* Turns the wording of an attribution ("Ibn Kathīr; Ruways via Abū al-Ṭayyib;
   remaining readers") into the transmitters who hold the reading.

   A witness is one of the twenty transmitters with an extent:
     all       the transmitter reads it so, without qualification
     some      by some of the transmitter's routes, or with disagreement
     isolated  a solitary report (infirād), which al-Nashr sets apart
     wasl      only when continuing to the next word
     waqf      only when pausing
     ibtida    only when starting on the word
   A reader can also be named through someone other than the reader's two
   transmitters. That is recorded beside the witnesses, as `outside`.

   "The rest" (al-bāqūn) is worked out against the other readings of the same
   word, so it can only be resolved for a whole word at a time. Anything the
   rules below cannot read must have an entry in qiraat-attributions.mjs, and
   the import stops if it does not. */
import { READERS, SLOTS } from '../../../src/data/quran/qiraat-readers.ts';
import { ATTRIBUTIONS, BY_READING } from './qiraat-attributions.mjs';

const slotIds = SLOTS.map((slot) => slot.id);
const readerSlots = new Map(READERS.map((reader) => [reader.id, reader.transmitters.map((t) => t.id)]));

/* Names as the catalog writes them. Longer forms come first when matching. */
const NAMES = new Map([
  ['Nāfiʿ', 'nafi'], ['Ibn Kathīr', 'ibn-kathir'], ['Abū ʿAmr', 'abu-amr'], ['Ibn ʿĀmir', 'ibn-amir'],
  ['ʿĀṣim', 'asim'], ['Ḥamza', 'hamza'], ['al-Kisāʾī', 'kisai'], ['Abū Jaʿfar', 'abu-jafar'], ['Yaʿqūb', 'yaqub'],
  ['Khalaf (tenth reader)', 'khalaf'], ['Khalaf (tenth)', 'khalaf'], ['Khalaf al-ʿĀshir', 'khalaf'],
  /* A bare "Khalaf" beside a reader's name is the tenth reader; as Ḥamza's
     transmitter he is always named with him, and those have their own entries. */
  ['Khalaf', 'khalaf'],
  ['Qālūn', 'qalun'], ['Warsh', 'warsh'], ['al-Bazzī', 'bazzi'], ['Qunbul', 'qunbul'],
  ['al-Dūrī from Abū ʿAmr', 'duri-amr'], ['al-Sūsī', 'susi'], ['Hishām', 'hisham'], ['Ibn Dhakwān', 'ibn-dhakwan'],
  ['Abū Bakr (Shuʿba)', 'shuba'], ['Shuʿba', 'shuba'], ['Abū Bakr', 'shuba'], ['Ḥafṣ from ʿĀṣim', 'hafs'], ['Ḥafṣ', 'hafs'],
  ['Khallād', 'khallad'], ['Ibn Wardān', 'ibn-wardan'], ['Ibn Jammāz', 'ibn-jammaz'],
  ['Ruways', 'ruways'], ['Rawḥ from Yaʿqūb', 'rawh'], ['Rawḥ', 'rawh'], ['Isḥāq', 'ishaq'], ['Idrīs', 'idris'],
]);
const namePattern = [...NAMES.keys()].sort((a, b) => b.length - a.length).map((name) => name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|');

const REST = /^(?:All |all )?(?:remaining|other|the other)(?: principal)? (?:readers|routes|readers\/routes|readers\/states|readers and states)$/i;
const NAME = new RegExp(`^(${namePattern})$`);
const STATE = new RegExp(`^((?:(?:${namePattern})(?:, | and |,? and )?)+) (?:in )?(both states|connection and pause|both connection and pause|connection only|connection|pause only|pause)$`);
const ROUTE = new RegExp(`^(isolated |reported )?(${namePattern}) (?:via|through) (.+)$`);
const FROM = new RegExp(`^(isolated )?[^;]+ from (${namePattern})( \\(isolated\\))?$`);

const EXTENT_OF_STATE = {
  'both states': 'all', 'connection and pause': 'all', 'both connection and pause': 'all',
  connection: 'wasl', 'connection only': 'wasl', pause: 'waqf', 'pause only': 'waqf',
};

/** One clause of an attribution as [id, extent] pairs, ['rest'], or null when it cannot be read. */
function readClause(clause) {
  if (REST.test(clause)) return [['rest', 'all']];
  const name = clause.match(NAME);
  if (name) return [[NAMES.get(name[1]), 'all']];
  const state = clause.match(STATE);
  if (state) {
    const names = state[1].match(new RegExp(namePattern, 'g'));
    return names.map((n) => [NAMES.get(n), EXTENT_OF_STATE[state[2]]]);
  }
  const route = clause.match(ROUTE);
  if (route) return [[NAMES.get(route[2]), route[1] === 'isolated ' || /\(isolated\)$/.test(route[3]) ? 'isolated' : 'some']];
  const from = clause.match(FROM);
  /* "Zayd from Yaʿqūb" is not one of the reader's two transmitters: read by hand. */
  if (from && !/\bexcept\b/.test(clause) && !readerSlots.has(NAMES.get(from[2]))) return [[NAMES.get(from[2]), from[1] || from[3] ? 'isolated' : 'some']];
  return null;
}

const MARKS = { '~': 'some', '?': 'isolated', '>': 'wasl', '|': 'waqf', '^': 'ibtida', '*': 'outside' };

/** The hand-read notation of qiraat-attributions.mjs: "nafi hisham~ rest -khalaf". */
function readNotation(notation) {
  return notation.split(/\s+/).filter(Boolean).map((term) => {
    if (term.startsWith('-')) return [term.slice(1), 'out'];
    const mark = MARKS[term.at(-1)];
    return mark ? [term.slice(0, -1), mark] : [term, 'all'];
  });
}

/** An attribution as terms, with the wording to print. `missed` lists the clauses nothing could read.
    `notation` is that of a reading from the supplement, which needs no reading of its wording. */
export function readAttribution(text, id, notation) {
  const wording = text.trim().replace(/\.$/, '');
  const hand = notation ? { who: notation } : BY_READING[id] ?? ATTRIBUTIONS[wording];
  if (hand) return { terms: readNotation(hand.who), wording: hand.say ?? wording, by: 'hand' };
  const clauses = wording.split(';').map((clause) => clause.trim()).filter(Boolean);
  const read = clauses.map(readClause);
  const missed = clauses.filter((_, i) => !read[i]);
  return missed.length ? { terms: [], wording, by: 'none', missed } : { terms: read.flat(), wording, by: 'rule' };
}

const slotsOf = (id) => {
  if (id === 'every') return slotIds;
  const slots = readerSlots.get(id) ?? (slotIds.includes(id) ? [id] : null);
  if (!slots) throw new Error(`Qira'at: unknown reader "${id}" in an attribution.`);
  return slots;
};

/** Terms placed on the twenty transmitters. A transmitter's own term overrides its reader's. */
function place(terms) {
  const placed = new Map();
  const bySpecificity = [...terms].sort((a, b) => slotsOf(b[0]).length - slotsOf(a[0]).length);
  for (const [id, extent] of bySpecificity) {
    for (const slot of slotsOf(id)) {
      if (extent === 'out') placed.delete(slot);
      else placed.set(slot, extent);
    }
  }
  return placed;
}

/* What is left to "the rest" of a transmitter another reading already names. */
const LEFT_BY = { all: null, some: 'some', isolated: 'all', wasl: 'waqf', waqf: 'wasl', ibtida: 'wasl' };

/**
 * The witnesses of every reading of one word.
 * @param {{ id: string, attribution: string, notation?: string }[]} readings
 * @returns {Map<string, { wording: string, witnesses: { slot: string, extent: string, rest: boolean }[], outside: string[] }>} by reading id
 */
export function resolveWitnesses(readings) {
  const parsed = readings.map((reading) => {
    const { terms, by, missed, wording } = readAttribution(reading.attribution, reading.id, reading.notation);
    if (by === 'none') throw new Error(`Qira'at ${reading.id}: cannot read "${missed.join('" or "')}". Add the attribution to qiraat-attributions.mjs.`);
    const named = place(terms.filter(([id, extent]) => id !== 'rest' && extent !== 'outside'));
    const outside = terms.filter(([, extent]) => extent === 'outside').map(([id]) => id);
    const out = new Set(terms.filter(([, extent]) => extent === 'out').flatMap(([id]) => slotsOf(id)));
    return { id: reading.id, wording, named, outside, out, rest: terms.some(([id]) => id === 'rest') };
  });
  /* Named without limit here but by some routes elsewhere: the transmitter is divided. */
  for (const reading of parsed) {
    for (const [slot, extent] of reading.named) {
      if (extent === 'all' && parsed.some((other) => other !== reading && other.named.get(slot) === 'some')) reading.named.set(slot, 'some');
    }
  }
  return new Map(parsed.map((reading) => {
    const others = parsed.filter((other) => other !== reading);
    const witnesses = slotIds.flatMap((slot) => {
      const own = reading.named.get(slot);
      if (own) return [{ slot, extent: own, rest: false }];
      if (!reading.rest || reading.out.has(slot)) return [];
      const claims = others.map((other) => other.named.get(slot)).filter(Boolean);
      const left = claims.reduce((extent, claim) => (extent === null ? null : LEFT_BY[claim] === 'all' ? extent : LEFT_BY[claim]), 'all');
      return left ? [{ slot, extent: left, rest: true }] : [];
    });
    return [reading.id, { wording: reading.wording, witnesses, outside: reading.outside }];
  }));
}
