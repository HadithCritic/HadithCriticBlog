/* The pronouns: the hāʾ of ʿalayhim and its kind, the plural mīm, the hāʾ of
   "him" and "it", huwa and hiya, and anā. */
import { isStill, last, onset, opensStill, opensWithHamza } from './sounds.mjs';

/* A plural pronoun ends in hum, him, kum or tum. The mīm of ḥukm is of the root. */
const PLURAL_MIM = /[هك]ّ?[ُِ]ّ?م[ْ]?$|تّ?ُّ?م[ْ]?$/;
const ROOT_MIM = /حْكُم[ْ]?$/;
export const isPluralMim = (word) => PLURAL_MIM.test(word.text) && !ROOT_MIM.test(word.text);

const withSila = (text) => text.replace(/م[ْ]?$/, 'مُۥ');
const damma = (text) => text.replace(/هِ(?=م|نّ|نَّ|مَا)/, 'هُ');

/* The hāʾ of a dual or plural pronoun. */
const HA = /هِ(م[ْ]?|مُ|مَا|ن[َّ]{2})$/;
const THREE = /^(?:[وفأ]َ)*(?:عَلَ|إِلَ|لَدَ)يْهِ/;
const afterYa = (word) => { const ha = word.s.findLastIndex((x) => x.c === 'ه'); return ha > 0 && word.s[ha - 1].c === 'ي' && (word.s[ha - 1].long || isStill(word.s[ha - 1])); };

/* Verbs whose yāʾ fell before the pronoun, for a command or a jussive. */
const FALLEN_YA = /^(?:وَإِن يَ|يَ|[وف]َ?|أَوَلَمْ )?(?:يَأْتِهِمْ|تَأْتِهِم|يُخْزِهِمْ|يَكْفِهِمْ|فَاسْتَفْتِهِمْ|فَآتِهِمْ|آتِهِمْ|يُلْهِهِمُ|يُغْنِهِمُ|قِهِمُ|قِهِمْ|يُوَلِّهِمْ)$/;
export const fallenYa = (word) => FALLEN_YA.test(word.text.replace(/م$/, 'مْ')) || FALLEN_YA.test(word.text);
const RUWAYS_DIVIDED = new Set(['15:3', '24:32', '40:7', '40:9']);

const followed = (words, i, next) => words[i + 1] ?? next;

const plain = { id: 'plain', who: 'rest' };

/** Whether a word ends in the hāʾ of "him" or "it". */
export function isPronounHa(word) {
  const ha = last(word);
  return word.s.length > 1 && ha?.c === 'ه' && Boolean(ha.v) && ha.v !== 'a' && !ha.tan && !ha.dbl && !NOT_A_PRONOUN.test(word.text);
}

export const PRONOUNS = [
  {
    id: 'alayhum',
    ways: [{ id: 'i', who: 'rest' }, { id: 'u', who: 'hamza yaqub' }],
    * find(words) {
      for (const word of words) if (HA.test(word.text) && THREE.test(word.text)) yield { at: word.at, ways: /هِم/.test(word.text) ? undefined : [['i', 'rest'], ['u', 'yaqub']], forms: { i: word.text, u: damma(word.text) } };
    },
  },
  {
    id: 'hum-after-ya',
    ways: [{ id: 'i', who: 'rest' }, { id: 'u', who: 'yaqub' }],
    * find(words) {
      for (const word of words) if (HA.test(word.text) && !THREE.test(word.text) && afterYa(word)) yield { at: word.at, forms: { i: word.text, u: damma(word.text) } };
    },
  },
  {
    id: 'hum-fallen-ya',
    ways: [{ id: 'i', who: 'rest' }, { id: 'u', who: 'ruways' }],
    * find(words, next, { ref }) {
      for (const word of words) {
        if (!fallenYa(word) || ref === '8:16') continue;
        yield { at: word.at, ways: RUWAYS_DIVIDED.has(ref) ? [['i', 'rest'], ['u', 'ruways~']] : undefined, forms: { i: word.text, u: damma(word.text) } };
      }
    },
  },
  {
    id: 'mim',
    ways: [plain, { id: 'long', who: 'ibn-kathir abu-jafar qalun~' }],
    * find(words, next) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        if (isPluralMim(word) && after && !opensStill(after) && !opensWithHamza(after)) yield { at: word.at, forms: { plain: word.text, long: withSila(word.text) } };
      }
    },
  },
  {
    id: 'mim-hamza',
    ways: [plain, { id: 'long', who: 'ibn-kathir abu-jafar warsh qalun~' }],
    * find(words, next) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        if (isPluralMim(word) && after && opensWithHamza(after)) yield { at: word.at, forms: { plain: word.text, long: withSila(word.text) } };
      }
    },
  },
  {
    id: 'mim-joined',
    ways: [{ id: 'imu', who: 'rest' }, { id: 'imi', who: 'abu-amr' }, { id: 'umu', who: 'hamza kisai khalaf' }],
    * find(words, next, { ref }) {
      for (const [i, word] of words.entries()) {
        if (!/هِم[ُْ]?$/.test(word.text) || !opensStill(followed(words, i, next))) continue;
        const base = word.text.replace(/م[ُْ]?$/, 'م');
        const yaqub = afterYa(word) ? [['imi', 'abu-amr'], ['umu', 'hamza kisai khalaf yaqub']]
          : fallenYa(word) ? [['imi', 'abu-amr rawh ruways~'], ['umu', 'hamza kisai khalaf ruways~']]
            : [['imi', 'abu-amr yaqub'], ['umu', 'hamza kisai khalaf']];
        yield { at: word.at, ways: [['imu', 'rest'], ...yaqub], forms: { imu: `${base}ُ`, imi: `${base}ِ`, umu: `${base.replace(/هِم$/, 'هُم')}ُ` } };
      }
    },
  },
  {
    id: 'ha',
    ways: [{ id: 'short', who: 'rest' }, { id: 'long', who: 'ibn-kathir' }],
    * find(words, next, { ref }) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        const ha = last(word);
        const before = word.s.at(-2);
        if (!isPronounHa(word) || !after || opensStill(after) || !(before.long || isStill(before))) continue;
        yield { at: word.at, forms: { short: word.text, long: word.text + (ha.v === 'i' ? 'ۦ' : 'ۥ') } };
      }
    },
  },
  {
    id: 'huwa',
    ways: [{ id: 'full', who: 'rest' }, { id: 'still', who: 'qalun abu-jafar abu-amr kisai' }],
    * find(words) {
      for (const word of words) if (/^[وفل]َه[ُِ][وي]َ$/.test(word.text)) yield { at: word.at, forms: { full: word.text, still: word.text.replace(/ه[ُِ]/, 'هْ') } };
    },
  },
  {
    id: 'ana',
    ways: [{ id: 'short', who: 'rest' }, { id: 'long', who: 'nafi abu-jafar' }],
    * find(words, next) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        if (!/^(?:[وف]َ)?أَنَا$/.test(word.text) || !after || !opensWithHamza(after)) continue;
        yield { at: word.at, ways: onset(after).v === 'i' ? [['short', 'rest'], ['long', 'qalun~']] : undefined, forms: { short: word.text.replace(/ا$/, ''), long: word.text } };
      }
    },
  },
];

/* Words that end in a hāʾ of their own: wajh, fiqh, Allāh and the like. */
const NOT_A_PRONOUN = /(?:اللَّه|لِلَّه|إِلَٰه|الْإِلَٰه|وَجْه|كُرْه|شِبْه|مَكْرُوه|نَفْقَه|نَنتَه|سَفِيه|تَشَابَه|مُتَشَابِه|فَوَاكِه|تَفْقَه|يَنتَه|السَّفَه|شُبِّه|هَٰذِه|إِكْرَاه|الْوُجُوه|وَانْه)[َُِ]?$/;
