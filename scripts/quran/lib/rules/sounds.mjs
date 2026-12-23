/* A voweled word of the verse text as the sounds it makes, for the rules of
   recitation. Each sound is a letter with its vowel. A long vowel is a sound of
   its own, a waṣl alif is kept because it matters where a word begins, and
   letters that are written but not sounded are left out.

   { c: letter, v: 'a' | 'i' | 'u' | '', tan: tanwīn, dbl: doubled,
     long: a letter of prolongation, wasl: a waṣl alif, at: [start, end] in the word } */

const VOWELS = { '\u064e': 'a', '\u064f': 'u', '\u0650': 'i' };
const TANWIN = { '\u064b': 'a', '\u064c': 'u', '\u064d': 'i' };
const HAMZA = new Set([...'ءأإؤئ']);
const MARK = /[\u064b-\u0652\u0670]/;

/* An alif after one of these openings belongs to the word, though its next letter is doubled. */
const ALIF_OF_THE_WORD = /^[وف]?كَافَّة/;
/* The wāw of these is written and not sounded. */
const SILENT_WAW = /^[وفبلك]?[\u064b-\u0652]*أُول(?:[َُِ]?[ئو]|َٰئ|ِي|َاء|َات)/;

function read(word) {
  const out = [];
  for (let i = 0; i < word.length; i += 1) {
    const char = word[i];
    if (char === '\u0640') continue;
    if (!MARK.test(char) && char !== '\u06e5' && char !== '\u06e6') {
      out.push({ c: HAMZA.has(char) || char === 'آ' ? 'ء' : char, seat: char, v: '', tan: false, dbl: false, still: false, dag: false, at: [i, i + 1] });
      continue;
    }
    if (char === '\u06e5' || char === '\u06e6') { out.push({ c: char === '\u06e5' ? 'و' : 'ي', seat: char, v: '', tan: false, dbl: false, still: false, dag: false, long: true, at: [i, i + 1] }); continue; }
    const last = out.at(-1);
    last.at[1] = i + 1;
    if (char === '\u0651') last.dbl = true;
    else if (char === '\u0652') last.still = true;
    else if (char === '\u0670') last.dag = true;
    else if (TANWIN[char]) { last.v = TANWIN[char]; last.tan = true; }
    else last.v = VOWELS[char];
  }
  return out;
}

const PREFIXES = new Set([...'وفبكل']);

/** The sounds of one word. */
export function sounds(text) {
  const word = text.normalize('NFC').replace(/\u0651([\u064b-\u0650])/g, '$1\u0651');
  const ls = read(word);
  const out = [];
  const silentWaw = SILENT_WAW.test(word);
  ls.forEach((l, i) => {
    const before = out.at(-1);
    const next = ls[i + 1];
    const plain = !l.v && !l.dbl && !l.still;
    if (l.long) { out.push(l); return; }
    if (l.seat === 'آ') { out.push({ ...l, v: 'a' }, { ...l, c: 'ا', seat: 'آ', long: true }); return; }
    if (l.c === 'ا' && plain) {
      if (before?.tan || (before?.c === 'و' && i === ls.length - 1)) return;
      const opens = ls.slice(0, i).every((k) => PREFIXES.has(k.c) || k.c === 'ء') && i < 3;
      const closed = next && (next.still || next.dbl || (!next.v && !next.dag && next.c === 'ل' && ls[i + 2]?.dbl) || (!next.v && !next.dag && !'اوي'.includes(next.c)));
      if (i === 0 || (opens && closed && !ALIF_OF_THE_WORD.test(word))) { out.push({ ...l, wasl: true }); return; }
      if (before?.v === 'a') out.push({ ...l, long: true });
      return;
    }
    if (l.c === 'ى' && !l.v) {
      if (before?.tan) return;
      out.push({ ...l, c: 'ا', long: true });
      return;
    }
    if (l.c === 'و' && plain && !l.dag && before?.v === 'u' && !before.long) { if (!(silentWaw && before.c === 'ء')) out.push({ ...l, long: true }); return; }
    if (l.c === 'ي' && plain && !l.dag && before?.v === 'i' && !before.long) { out.push({ ...l, long: true }); return; }
    out.push(l.c === 'ى' ? { ...l, c: 'ي' } : l);
    if (l.dag) out.push({ ...l, c: 'ا', v: '', dbl: false, long: true, small: true });
  });
  return out;
}

/** A word that keeps its text, its place and its sounds. */
export const hear = (text, at) => ({ text: text.normalize('NFC'), at, s: sounds(text) });

export const last = (word) => word.s.at(-1);
/** The word as it goes on from the one before: its waṣl alif is dropped. */
export const onset = (word) => { const [first, second] = word.s; return first?.wasl ? second : first; };
export const opensWithWasl = (word) => Boolean(word?.s[0]?.wasl);
/** The next word opens with a letter that has no vowel, once joined: a waṣl alif was before it. */
export const opensStill = opensWithWasl;
export const opensWithHamza = (word) => Boolean(word) && word.s[0]?.c === 'ء' && !word.s[0].wasl;
export const isStill = (sound) => Boolean(sound) && !sound.v && !sound.long && !sound.wasl;
/* The letters that open some surahs, read by their names. */
export const DISJOINED = new Set(['الم', 'المص', 'الر', 'المر', 'كهيعص', 'طه', 'طسم', 'طس', 'يس', 'ص', 'حم', 'عسق', 'ق', 'ن']);

/** The word's text with one of its sounds written another way. */
export function rewrite(word, index, written) {
  const text = word.text.replace(/\u0651([\u064b-\u0650])/g, '$1\u0651');
  const [from, to] = word.s[index].at;
  return text.slice(0, from) + written + text.slice(to);
}
/** The letter that lengthens a vowel, and the mark of that vowel. */
export const LONG_LETTER = { a: 'ا', i: 'ي', u: 'و' };
export const VOWEL_MARK = { a: '\u064e', i: '\u0650', u: '\u064f' };
export const plainText = (text) => text.replace(/[\u064b-\u0652\u0670]/g, '');
/** A word whose last letter has lost its vowel, and one whose first letter is doubled: how a merging is written. */
export const stilled = (text) => text.replace(/[\u064b-\u0650\u0652]$/, '');
export const doubled = (text) => text.replace(/^(.)([\u064b-\u0650]?)\u0651?/, '$1$2\u0651');
/** The place of a word and the one after it, if that is in the same verse, with both in one of its forms. */
export function pair(words, i, after, first, second) {
  const inVerse = words[i + 1] === after;
  return { at: [words[i].at[0], inVerse ? after.at[1] : words[i].at[1]], form: inVerse ? `${first} ${second}` : first };
}
