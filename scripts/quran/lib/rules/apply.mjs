/* Finds every place where a rule of recitation divides the ten readers.

   A rule is read against each transmitter's own text: the printed text with
   the forms the Atlas gives that transmitter. So a reader who has another word
   at a place, one the rule does not touch, is left out of it there. */
import { SLOTS } from '../../../../src/data/quran/qiraat-readers.ts';
import { resolveWitnesses } from '../qiraat-witnesses.mjs';
import { hear } from './sounds.mjs';

const MARK = { all: '#', some: '~', isolated: '?', wasl: '>', waqf: '|', ibtida: '^' };

const patterns = new Map();
/** The twenty marks of each way of a rule, from its notation. */
export function marksOf(ways) {
  const key = JSON.stringify(ways);
  if (!patterns.has(key)) {
    const resolved = resolveWitnesses(ways.map(([id, notation]) => ({ id, attribution: id, notation })));
    patterns.set(key, new Map(ways.map(([id]) => {
      const held = new Map(resolved.get(id).witnesses.map((w) => [w.slot, MARK[w.extent]]));
      return [id, SLOTS.map((slot) => held.get(slot.id) ?? '.')];
    })));
  }
  return patterns.get(key);
}

/* Entries of the Atlas that are themselves examples of a general rule: the
   printed form stands in every transmitter's text, for the rule to work on. */
const EXAMPLES = new Set(['1:7:4', '1:7:7', '2:6:5', '2:29:16', '2:259:6', '2:271:10', '11:42:1', '22:45:7', '22:58:16', '29:64:11']);

/* Atlas forms written without the small alif of the printed text. */
const SMALL_ALIF = [[/لَكِنّ/g, 'لَٰكِنّ'], [/لَكِنِ/g, 'لَٰكِنِ'], [/هَذَ/g, 'هَٰذَ'], [/الرَّحْمَن/g, 'الرَّحْمَٰن'], [/يْ$/, 'ي'], [/وْ$/, 'و']];
const spelled = (form) => SMALL_ALIF.reduce((text, [from, to]) => text.replace(from, (match) => (/[يو]ْ$/.test(match) && !/[ُِ][يو]ْ$/.test(text) ? match : to)), form);

/** The forms a transmitter reads a word in when going on: outright, or by some routes. */
function formsOf(word, slot) {
  const held = word.readings.filter((reading) => '#~>'.includes(reading.who[slot]));
  return held.length ? held : [word.readings[word.printed]];
}

/* A tanwīn that takes a vowel before the next word: the word itself is the printed one. */
const isJoinedTanwin = (token, form) => /[\u064b-\u064d]ا?$/.test(token) && /ن[ُِ]$/.test(form);

function build(tokens, variants, chosen) {
  const words = [];
  for (let i = 1; i <= tokens.length; i += 1) {
    const v = variants.findIndex((word) => word.at[0] === i);
    const reading = v < 0 ? null : chosen[v];
    if (!reading || reading === variants[v].readings[variants[v].printed] || isJoinedTanwin(tokens[i - 1], reading.form)) { words.push(hear(tokens[i - 1], [i, i])); continue; }
    const [from, to] = variants[v].at;
    const parts = spelled(reading.form).split(' ').filter(Boolean);
    const one = parts.length === to - from + 1;
    parts.forEach((part, p) => words.push(hear(part, one ? [from + p, from + p] : [from, to])));
    i = to;
  }
  return words;
}

/**
 * One verse in each distinct text the transmitters have of it. Where a
 * transmitter is divided over a word, each of the forms makes a text.
 * @returns {{ words: object[], slots: number[] }[]}
 */
export function textsOf(ref, tokens, variants) {
  const byText = new Map();
  const add = (chosen, slot) => {
    const key = chosen.map((reading) => reading?.form ?? '').join('|');
    if (!byText.has(key)) byText.set(key, { chosen, slots: [] });
    const held = byText.get(key).slots;
    if (!held.includes(slot)) held.push(slot);
  };
  SLOTS.forEach((_, slot) => {
    const forms = variants.map((word) => (EXAMPLES.has(`${ref}:${word.at[0]}`) ? [null] : formsOf(word, slot)));
    const base = forms.map(([first]) => first);
    add(base, slot);
    forms.forEach((held, v) => held.slice(1).forEach((other) => add(base.with(v, other), slot)));
  });
  return [...byText.values()].map(({ chosen, slots }) => ({ words: build(tokens, variants, chosen), slots }));
}

const keyOf = (found) => `${found.at.join('-')}${found.part ?? ''}`;

const PRINTED = SLOTS.findIndex((slot) => slot.id === 'hafs');
const wordsAt = (words, [from, to]) => words.filter((word) => word.at[0] >= from && word.at[1] <= to).map((word) => word.text).join(' ');

/**
 * How a way is written: in the words of those who read it, Hafs's first. Where
 * they have different words there, every form is given.
 */
function formOf(id, hits) {
  const own = hits.filter((hit) => hit.forms[id] && hit.slots.some((slot) => (hit.marks.get(id)?.[slot] ?? '.') !== '.'));
  const from = own.find((hit) => hit.slots.includes(PRINTED) && hit.marks.get(id)[PRINTED] !== '.');
  const forms = from ? [from.forms[id]] : [...new Set(own.map((hit) => hit.forms[id]))];
  return forms.length ? { form: forms.join(' · ') } : {};
}

/** What one mark becomes when only some of a transmitter's texts have the place. */
const partly = (mark) => (mark === '.' ? '.' : mark === '#' ? '~' : mark);

/**
 * The places of one rule in a verse. A place counts when it divides the readers;
 * a rule marked `alone` also counts one where the rest have another word, unless
 * those who are left all read it in the rule's first, plain way.
 * @param {{ ways: { id: string, who: string }[], find: Function }} rule
 * `heard` is the word itself where the place is not in the printed text's word.
 * @returns {{ at: [number, number], ways: { id: string, who: string, form?: string }[], heard?: string, note?: string }[]}
 */
export function placesOf(rule, verse, following) {
  /* place key -> the texts that have it, each with its marks */
  const places = new Map();
  for (const text of verse.texts) {
    const next = following?.texts.find((other) => other.slots.includes(text.slots[0]))?.words[0] ?? null;
    for (const found of rule.find(text.words, next, verse)) {
      const ways = (found.ways ?? rule.ways.map(({ id, who }) => [id, who]));
      const key = keyOf(found);
      if (!places.has(key)) places.set(key, { at: found.at, hits: [], ...(found.note ? { note: found.note } : {}) });
      places.get(key).hits.push({ slots: text.slots, words: text.words, marks: marksOf(ways), forms: found.forms ?? {} });
    }
  }
  const textsHeld = SLOTS.map((_, slot) => verse.texts.filter((text) => text.slots.includes(slot)).length);
  const ids = rule.ways.map(({ id }) => id);
  return [...places.values()].map(({ at, hits, note }) => {
    const ways = ids.map((id) => {
      const who = SLOTS.map((_, slot) => {
        const held = hits.filter((hit) => hit.slots.includes(slot)).map((hit) => hit.marks.get(id)?.[slot] ?? '.');
        const said = held.filter((mark) => mark !== '.');
        if (!said.length) return '.';
        return held.length === textsHeld[slot] && said.length === held.length && new Set(said).size === 1 ? said[0] : partly(said[0]);
      }).join('');
      return { id, who, ...formOf(id, hits) };
    }).filter((way) => /[^.]/.test(way.who));
    const heard = hits.some((hit) => hit.slots.includes(PRINTED)) ? null : wordsAt(hits[0].words, at);
    return { at, ways, ...(heard ? { heard } : {}), ...(note ? { note } : {}) };
  }).filter((place) => place.ways.length > 1 || (rule.alone && place.ways.length && place.ways[0].id !== rule.ways[0].id)).sort((a, b) => a.at[0] - b.at[0]);
}
