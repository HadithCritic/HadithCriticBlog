/* The hamza after a letter that has no vowel: its vowel moved to that letter,
   a slight pause before it, and how Ḥamza and Hishām stop on a hamza. */
import { DISJOINED, LONG_LETTER, VOWEL_MARK, isStill, last, opensWithHamza, plainText, rewrite } from './sounds.mjs';
import { isPluralMim } from './pronouns.mjs';

const SOFT = '\u06ec';
const followed = (words, i, next) => words[i + 1] ?? next;

/** Where the lām of "the" stands before a hamza in a word, or -1. */
export function articleBeforeHamza(word) {
  const k = word.s.findIndex((sound, i) => sound.c === 'ل' && isStill(sound) && word.s[i + 1]?.c === 'ء' && (word.s[i - 1]?.wasl || (word.s[i - 1]?.c === 'ل' && i < 4)));
  return k;
}
/** A hamza after a still letter inside the word, the lām of "the" aside: its place, or -1. */
const insideAfterStill = (word) => word.s.findIndex((sound, i) => i > 0 && sound.c === 'ء' && !sound.wasl && isStill(word.s[i - 1]) && word.s[i - 1].c !== 'ء' && i - 1 !== articleBeforeHamza(word));

const endsStill = (word) => { const end = last(word); return DISJOINED.has(word.text) || Boolean(end?.tan) || isStill(end); };

/* The alif that carried the hamza stays, without it. */
const seatOnly = (text) => text.replace(/^[أإ][َُِ]?/, 'ا').replace(/^آ/, 'ا');
const vowelOf = (word) => VOWEL_MARK[word.s[0].v];

function moved(word, after) {
  const end = last(word);
  if (end?.tan) {
    const base = word.text.replace(/[\u064b-\u064d](\u0651?)ا?$/, `${VOWEL_MARK[end.v]}$1`).replace(/ى?[\u064b]ى?$/, VOWEL_MARK.a);
    return `${base}ن${vowelOf(after)} ${seatOnly(after.text)}`;
  }
  return `${word.text.replace(/\u0652$/, '')}${vowelOf(after)} ${seatOnly(after.text)}`;
}

const KEEP = { id: 'hamza', who: 'rest' };

export const MOVED_VOWEL = [
  {
    id: 'moved', ways: [KEEP, { id: 'moved', who: 'warsh' }],
    * find(words, next, { ref }) {
      for (const [i, word] of words.entries()) {
        const k = articleBeforeHamza(word);
        if (k >= 0) {
          const now = /^آلْآنَ|^الْآنَ|^فَالْآنَ/.test(word.text);
          const who = !now ? 'warsh' : ref === '10:51' || ref === '10:91' ? 'warsh qalun ibn-wardan' : 'warsh ibn-wardan~';
          if (ref === '53:50') continue;
          const [from] = word.s[k].at;
          const [, to] = word.s[k + 1].at;
          const text = word.text;
          const long = word.s[k + 1].seat === 'آ';
          yield { at: word.at, part: 'al', ways: [['hamza', 'rest'], ['moved', who]], forms: { hamza: text, moved: `${text.slice(0, from)}ل${VOWEL_MARK[word.s[k + 1].v]}ا${long ? '' : text.slice(to)}${long ? text.slice(word.s[k + 1].at[1]) : ''}` } };
        }
        const after = followed(words, i, next);
        if (!after || !endsStill(word) || !opensWithHamza(after) || isPluralMim(word)) continue;
        const who = ref === '55:54' && after.text.startsWith('إِسْتَبْرَق') ? 'warsh ruways' : ref === '69:19' && /كِتَابِيَهْ$/.test(word.text) ? 'warsh~' : 'warsh';
        yield { at: [word.at[0], words[i + 1]?.at[1] ?? word.at[1]], part: 'two', ways: [['hamza', 'rest'], ['moved', who]], forms: { hamza: `${word.text} ${after.text}`, moved: moved(word, after) } };
      }
    },
  },
  {
    id: 'moved-words', ways: [KEEP, { id: 'moved', who: 'ibn-kathir' }],
    * find(words, next, { ref }) {
      for (const word of words) {
        const plain = plainText(word.text);
        const say = (who, form) => ({ at: word.at, ways: [['hamza', 'rest'], ['moved', who]], forms: { hamza: word.text, moved: form } });
        if (/قُرْآن/.test(word.text)) yield say('ibn-kathir', word.text.replace('رْآ', 'رَا'));
        else if (/^[وف]َاسْأَل/.test(word.text)) yield say('ibn-kathir kisai khalaf', word.text.replace('اسْأَ', 'سَ'));
        else if (/^ردءا$/.test(plain)) yield say('nafi abu-jafar', 'رِدًا');
        else if (ref === '3:91' && /^ملء$/.test(plain)) yield say('ibn-wardan~ warsh~', 'مِلُ');
      }
    },
  },
  {
    id: 'ad', ways: [{ id: 'apart', who: 'rest' }, { id: 'merged', who: 'nafi abu-amr abu-jafar yaqub' }, { id: 'merged-hamza', who: 'qalun~' }],
    * find(words, next, { ref }) {
      if (ref === '53:50') yield { at: [3, 4], ways: [['apart', 'ibn-kathir ibn-amir asim hamza kisai khalaf'], ['merged', 'warsh qalun~ abu-amr abu-jafar yaqub'], ['merged-hamza', 'qalun~']], forms: { apart: 'عَادًا الْأُولَىٰ', merged: 'عَادًا لُّولَىٰ', 'merged-hamza': 'عَادًا لُّؤْلَىٰ' } };
    },
  },
];

const PAUSERS = 'khalaf-hamza~ khallad~ ibn-dhakwan~ hafs~ idris~';
const pause = (words) => [['on', 'rest'], ['pause', words]];
const MARK_PAUSE = 'ۜ';

export const SLIGHT_PAUSE = [
  {
    id: 'pause-al', ways: [{ id: 'on', who: 'rest' }, { id: 'pause', who: PAUSERS }],
    * find(words) {
      for (const word of words) {
        const k = articleBeforeHamza(word);
        if (k >= 0) yield { at: word.at, ways: pause(PAUSERS), forms: { on: word.text, pause: rewrite(word, k, `لْ${MARK_PAUSE}`) } };
        else if (/شَيْء|شَيْئ/.test(word.text)) yield { at: word.at, ways: pause(PAUSERS), forms: { on: word.text, pause: word.text.replace('شَيْ', `شَيْ${MARK_PAUSE}`) } };
      }
    },
  },
  {
    id: 'pause-apart', ways: [{ id: 'on', who: 'rest' }, { id: 'pause', who: PAUSERS }],
    * find(words, next) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        if (!after || !endsStill(word) || !opensWithHamza(after)) continue;
        yield { at: [word.at[0], words[i + 1]?.at[1] ?? word.at[1]], ways: pause(PAUSERS), forms: { on: `${word.text} ${after.text}`, pause: `${word.text}${MARK_PAUSE} ${after.text}` } };
      }
    },
  },
  {
    id: 'pause-inside', ways: [{ id: 'on', who: 'rest' }, { id: 'pause', who: PAUSERS }],
    * find(words) {
      for (const word of words) {
        const k = insideAfterStill(word);
        if (k > 0 && !/شَيْء|شَيْئ/.test(word.text)) yield { at: word.at, ways: pause(PAUSERS), forms: { on: word.text, pause: rewrite(word, k - 1, `${word.s[k - 1].c}ْ${MARK_PAUSE}`) } };
      }
    },
  },
  {
    id: 'pause-letters', ways: [{ id: 'on', who: 'rest' }, { id: 'pause', who: 'abu-jafar' }],
    * find(words) {
      for (const word of words) if (DISJOINED.has(word.text)) yield { at: word.at, forms: { on: word.text, pause: [...word.text].join(`${MARK_PAUSE} `) + MARK_PAUSE } };
    },
  },
  {
    id: 'pause-hafs', ways: [{ id: 'on', who: 'rest' }, { id: 'pause', who: 'hafs~' }],
    * find(words, next, { ref }) {
      const at = { '18:1': 'عِوَجًا', '36:52': 'مَّرْقَدِنَا', '75:27': 'مَنْ', '83:14': 'بَلْ' }[ref];
      if (!at) return;
      const word = words.find((each) => each.text === at);
      if (word) yield { at: word.at, forms: { on: word.text, pause: `${word.text.replace(/ًا$/, 'ا')}${MARK_PAUSE}` } };
    },
  },
];

/* --- Ḥamza and Hishām stopping ------------------------------------------- */

/* A yāʾ or wāw that is not of the root, which only merges. */
const ADDED = /بريء|بريئ|النسيء|قروء|خطيئ|هنيئ|مريئ/;
const ASKED = /^[وف]?سَأَل/;

/** How many sounds before a hamza are particles joined to the word: "and", "so", "by", "for", "like". */
const afterParticles = (word, k) => k > 0 && !ASKED.test(word.text) && /[أإآئؤ]/.test(word.s[k].seat) && word.s.slice(0, k).every((sound) => 'وفبكلس'.includes(sound.c) ? Boolean(sound.v) : sound.c === 'ء' && sound.v === 'a')
  && (/[أإآ]/.test(word.s[k].seat) || word.s[k - 1].c === 'ء');

function stopOn(word, k) {
  const sound = word.s[k];
  const before = word.s[k - 1];
  const after = word.s[k + 1];
  const plain = plainText(word.text);
  const final = !after && !(sound.tan && sound.v === 'a');
  const both = (id, text, more = {}) => ({ ways: [['hamza', 'rest'], [id, final ? 'hamza hisham~' : 'hamza']], forms: { hamza: word.text, [id]: text, ...more } });
  if (final) {
    if (before.long && before.c === 'ا') return both('long', rewrite(word, k, ''));
    if (before.v && !before.long) return both('long', rewrite(word, k, LONG_LETTER[before.v]));
    const joined = rewrite(word, k, '');
    if (!'وي'.includes(before.c)) return both('moved', joined);
    const merged = `${joined.replace(/\u0652$/, '')}\u0651`;
    if (ADDED.test(plain)) return both('merged', merged);
    return { ways: [['hamza', 'rest'], ['moved', 'khalaf-hamza~ khallad~ hisham~'], ['merged', 'khalaf-hamza~ khallad~ hisham~']], forms: { hamza: word.text, moved: joined, merged } };
  }
  const seat = { a: 'ا', i: 'ى', u: 'و' };
  const soft = () => rewrite(word, k, `${sound.seat === 'آ' ? 'ا' : seat[sound.v]}${SOFT}${sound.tan ? { a: '\u064b', i: '\u064d', u: '\u064c' }[sound.v] : VOWEL_MARK[sound.v]}`);
  const letter = (as) => rewrite(word, k, `${as}${sound.tan ? '\u064b' : VOWEL_MARK[sound.v]}${sound.seat === 'آ' ? 'ا' : ''}`);
  if (isStill(sound)) return before.wasl ? null : both('long', rewrite(word, k, LONG_LETTER[before.v]));
  if (afterParticles(word, k)) {
    const [id, text] = sound.v === 'a' && before.v === 'i' ? ['ya', letter('ي')] : ['soft', soft()];
    return { ways: [['hamza', 'rest hamza~'], [id, 'hamza~']], forms: { hamza: word.text, [id]: text } };
  }
  if (k - 1 === articleBeforeHamza(word)) return { ways: [['hamza', 'rest hamza~'], ['moved', 'hamza~']], forms: { hamza: word.text, moved: rewrite(word, k, `${VOWEL_MARK[sound.v]}ا`).replace('\u0652\u064e', '\u064e').replace('\u0652\u064f', '\u064f').replace('\u0652\u0650', '\u0650') } };
  if (before.long && before.c === 'ا') {
    const called = /^(?:و?يا|و?ها|ه)[أؤ]/.test(plain) && k === 2 + (word.s[0].c === 'و' && 1);
    return called ? { ways: [['hamza', 'rest hamza~'], ['soft', 'hamza~']], forms: { hamza: word.text, soft: soft() } } : both('soft', soft());
  }
  if (before.long || isStill(before)) {
    const glide = 'وي'.includes(before.c);
    const joined = rewrite(word, k, `${sound.tan ? '\u064b' : VOWEL_MARK[sound.v]}${sound.seat === 'آ' ? 'ا' : ''}`).replace(/\u0652([\u064b-\u0650])/, '$1');
    if (!glide) return both('moved', joined);
    const from = before.at[0];
    const merged = joined.slice(0, from) + joined.slice(from).replace(/^(.[\u064b-\u0650])/, '$1\u0651');
    if (ADDED.test(plain)) return both('merged', merged);
    return { ways: [['hamza', 'rest'], ['moved', 'hamza~'], ['merged', 'hamza~']], forms: { hamza: word.text, moved: joined, merged } };
  }
  if (sound.v === 'a' && before.v === 'i') return both('ya', letter('ي'));
  if (sound.v === 'a' && before.v === 'u') return both('waw', letter('و'));
  if (sound.v === 'u' && before.v === 'i' && after?.long) return { ways: [['hamza', 'rest'], ['soft', 'hamza~'], ['none', 'hamza~']], forms: { hamza: word.text, soft: soft(), none: rewrite(word, k, '').replace(/\u0650(\u0651?)و/, '\u064f$1و') } };
  return both('soft', soft());
}

export const STOPPING_ON_HAMZA = [
  {
    id: 'stop-hamza', when: 'stop',
    ways: [KEEP, ...['long', 'soft', 'waw', 'ya', 'moved', 'merged', 'none'].map((id) => ({ id, who: 'hamza' }))],
    * find(words) {
      for (const word of words) {
        for (let k = 1; k < word.s.length; k += 1) {
          if (word.s[k].c !== 'ء' || word.s[k].wasl) continue;
          const found = stopOn(word, k);
          if (found) yield { at: word.at, part: `h${k}`, ...found };
        }
      }
    },
  },
];
