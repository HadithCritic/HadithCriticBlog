/* The hamza: two in one word, two where words meet, and one alone. */
import { last, onset, opensWithHamza } from './sounds.mjs';

const followed = (words, i, next) => words[i + 1] ?? next;
const bare = (text) => text.replace(/[\u064b-\u0652\u0670]/g, '');

/* The between-sound is written as the letter that carries it, with a small high
   circle: the form is for the eye, and the explanation of the rule says how it sounds. */
const SOFT = '\u06ec';

/** How the second of two hamzas in one word is written when it is softened. */
const softened = (text, vowel) => text.replace(/^((?:[وف]َ)?أَ)[أإئؤ]([َُِ])/, (_, first, v) => `${first}${{ a: 'ا', i: 'ى', u: 'و' }[vowel]}${SOFT}${v}`);
const withAlif = (text) => text.replace(/^((?:[وف]َ)?أَ)/, '$1ا');

/** The vowel of a second hamza in a word that opens with the hamza of a question. */
function secondHamza(word) {
  const s = word.s[0]?.c !== 'ء' && 'وف'.includes(word.s[0]?.c) ? word.s.slice(1) : word.s;
  if (s[0]?.c !== 'ء' || s[0].v !== 'a' || s[1]?.c !== 'ء' || !s[1].v) return null;
  return { vowel: s[1].v, long: Boolean(s[2]?.long && s[1].v === 'a') };
}
/* Those who sound every hamza in full, but for a word or two of Hisham's. */
const FULL = 'ibn-dhakwan asim hamza kisai khalaf rawh';
const KEEP = `${FULL} hisham`;
const A_IMMA = /^أَئِمَّة/;

const TWO = [
  { id: 'both', who: 'rest' }, { id: 'soft', who: 'ibn-kathir' }, { id: 'soft-alif', who: 'qalun' }, { id: 'both-alif', who: 'hisham~' }, { id: 'long', who: 'warsh~' }, { id: 'waw', who: 'qunbul' },
];

/** Who reads which way where the second hamza has an a. */
function readersOfA(word, ref) {
  const plain = bare(word.text);
  if (ref === '43:58') return [['both', 'rest'], ['soft', 'nafi ibn-kathir abu-amr abu-jafar ibn-amir ruways']];
  if (/^أآمنتم|^أأامنتم|^آأمنتم/.test(plain) || (word.s[2]?.long && ['7:123', '20:71', '26:49'].includes(ref))) {
    const others = 'nafi bazzi abu-amr abu-jafar ibn-dhakwan hisham~ ruways hafs';
    return ref === '7:123'
      ? [['both', 'rawh hisham~ shuba hamza kisai khalaf'], ['soft', others], ['waw', 'qunbul']]
      : [['both', 'rawh hisham~ shuba hamza kisai khalaf'], ['soft', `${others} qunbul`]];
  }
  if (ref === '41:44') return [['both', 'hamza kisai khalaf shuba rawh'], ['soft', 'ibn-kathir hafs ruways warsh~ hisham~ ibn-dhakwan~'], ['soft-alif', 'qalun abu-amr abu-jafar hisham~ ibn-dhakwan~'], ['long', 'warsh~']];
  if (ref === '68:14') return [['both', 'hamza shuba rawh'], ['soft', 'ruways hisham~ ibn-dhakwan~'], ['soft-alif', 'abu-jafar hisham~ ibn-dhakwan~']];
  if (ref === '67:16') return [['both', `${FULL} hisham~`], ['soft', 'bazzi ruways warsh~'], ['soft-alif', 'qalun abu-amr abu-jafar hisham~'], ['both-alif', 'hisham~'], ['long', 'warsh~'], ['waw', 'qunbul']];
  const ibnDhakwan = ref === '17:61' ? ' ibn-dhakwan~' : '';
  return [['both', ibnDhakwan ? `asim hamza kisai khalaf rawh hisham~${ibnDhakwan}` : `${FULL} hisham~`], ['soft', `ibn-kathir ruways warsh~${ibnDhakwan}${ref === '46:20' ? ' hisham~' : ''}`], ['soft-alif', 'qalun abu-amr abu-jafar hisham~'], ['both-alif', 'hisham~'], ['long', 'warsh~']];
}
function readersOfI(ref) {
  const ruways = ref === '6:19' ? 'ruways~' : 'ruways';
  const softHisham = ref === '41:9' ? ' hisham~' : '';
  return [['both', `${FULL} hisham~${ref === '6:19' ? ' ruways~' : ''}`], ['soft', `ibn-kathir warsh ${ruways}`], ['soft-alif', `qalun abu-amr abu-jafar${softHisham}`], ['both-alif', 'hisham~']];
}
const readersOfU = (ref) => (ref === '43:19'
  ? [['soft', 'warsh qalun~'], ['soft-alif', 'abu-jafar qalun~']]
  : [['both', `${FULL} hisham~`], ['soft', 'warsh ibn-kathir ruways abu-amr~ qalun~'], ['soft-alif', `abu-jafar abu-amr~ qalun~${ref === '3:15' ? '' : ' hisham~'}`], ['both-alif', 'hisham~']]);

const twoForms = (text, vowel) => ({
  both: text, soft: softened(text, vowel), 'soft-alif': withAlif(softened(text, vowel)), 'both-alif': withAlif(text), long: text.replace(/^((?:[وف]َ)?أَ)[أإؤئ]َ/, '$1ا').replace(/^أَا/, 'آ'), waw: softened(text, vowel).replace(/^أَ/, 'وَ'),
});

export const TWO_IN_A_WORD = [
  {
    id: 'two-a', alone: true, ways: TWO,
    * find(words, next, { ref }) {
      for (const word of words) {
        const second = secondHamza(word);
        if (second?.vowel === 'a' && !A_IMMA.test(word.text)) yield { at: word.at, ways: readersOfA(word, ref), forms: twoForms(word.text.replace(/^أَآ/, 'أَأَا'), 'a') };
      }
    },
  },
  {
    id: 'two-i', alone: true, ways: TWO.filter(({ id }) => id !== 'long' && id !== 'waw'),
    * find(words, next, { ref }) {
      for (const word of words) {
        const second = secondHamza(word);
        if (second?.vowel === 'i' && !A_IMMA.test(word.text)) yield { at: word.at, ways: readersOfI(ref), forms: twoForms(word.text, 'i') };
      }
    },
  },
  {
    id: 'two-u', alone: true, ways: TWO.filter(({ id }) => id !== 'long' && id !== 'waw'),
    * find(words, next, { ref }) {
      for (const word of words) {
        const second = secondHamza(word);
        if (second?.vowel === 'u') yield { at: word.at, ways: readersOfU(ref), forms: twoForms(word.text, 'u') };
      }
    },
  },
  {
    id: 'aimma', ways: TWO.filter(({ id }) => id !== 'long' && id !== 'waw'),
    * find(words, next, { ref }) {
      for (const word of words) {
        if (!A_IMMA.test(word.text)) continue;
        const second = ref === '28:41' || ref === '32:24';
        yield { at: word.at, ways: [['both', `${FULL} hisham~`], ['soft', `ibn-kathir abu-amr qalun ruways ${second ? 'warsh~' : 'warsh'}`], ['soft-alif', `abu-jafar${second ? ' warsh~' : ''}`], ['both-alif', 'hisham~']], forms: twoForms(word.text, 'i') };
      }
    },
  },
  {
    id: 'two-wasl', ways: [{ id: 'long', who: 'every~' }, { id: 'soft', who: 'every~' }],
    * find(words) {
      for (const word of words) if (/^آل(?:ذَّكَرَيْنِ|لَّهُ|ْآنَ|آنَ|سِّحْرُ)/.test(word.text)) yield { at: word.at, ways: /سِّحْر/.test(word.text) ? [['long', 'abu-amr~ abu-jafar~'], ['soft', 'abu-amr~ abu-jafar~']] : undefined, forms: { long: word.text, soft: word.text.replace(/^آ/, `أَا${SOFT}`) } };
    },
  },
];

/* --- Two hamzas where two words meet ------------------------------------- */

/** The vowels of a hamza that ends one word and a hamza that opens the next. */
function meeting(word, after) {
  const from = last(word);
  if (from?.c !== 'ء' || !from.v || from.tan || !after || !opensWithHamza(after)) return null;
  return { first: from.v, second: onset(after).v, sura: word.s.at(-2) };
}
const softNext = { a: 'ا', i: 'ى', u: 'و' };
const pair = (word, after) => `${word.text} ${after.text}`;

const SAME = [
  { id: 'both', who: 'rest' }, { id: 'drop', who: 'abu-amr qunbul~ ruways~' }, { id: 'soft-first', who: 'qalun bazzi' }, { id: 'merge-first', who: 'qalun~ bazzi~' }, { id: 'soft-second', who: 'abu-jafar ruways~ warsh~ qunbul~' }, { id: 'long-second', who: 'warsh~ qunbul~' },
];
const sameForms = (word, after, vowel) => {
  const seat = softNext[vowel];
  const mark = { a: 'َ', i: 'ِ', u: 'ُ' }[vowel];
  const dropped = word.text.replace(/ء[َُِ]$/, '').replace(/ئ[َُِ]$/, '');
  const rest = after.text.replace(/^آ/, 'أَا').replace(/^[أإ][َُِ]/, '');
  return {
    both: pair(word, after), drop: `${dropped} ${after.text}`, 'soft-first': `${word.text.replace(/[ءئ]([َُِ])$/, `${seat}${SOFT}$1`)} ${after.text}`, 'merge-first': `${word.text.replace(/وءِ$/, 'وِّ')} ${after.text}`, 'soft-second': `${word.text} ${seat}${SOFT}${mark}${rest}`, 'long-second': `${word.text} ${{ a: 'ا', i: 'ي', u: 'و' }[vowel]}${rest}`,
  };
};

export const TWO_WHERE_WORDS_MEET = [
  {
    id: 'meet-same', alone: true, ways: SAME,
    * find(words, next, { ref }) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        const met = after && meeting(word, after);
        if (!met || met.first !== met.second) continue;
        const at = [word.at[0], words[i + 1]?.at[1] ?? word.at[1]];
        const nabi = /النَّبِيءِ$|لِلنَّبِيءِ$/.test(word.text);
        const ways = met.first === 'a' ? [['both', KEEP], ['drop', 'abu-amr qalun bazzi qunbul~ ruways~'], ['soft-second', 'abu-jafar ruways~ warsh~ qunbul~'], ['long-second', 'warsh~ qunbul~']]
          : nabi ? [['both', KEEP], ['soft-second', 'warsh~'], ['long-second', 'warsh~']]
            : ref === '12:53' ? [['both', KEEP], ['drop', 'abu-amr qunbul~ ruways~'], ['soft-first', 'qalun~ bazzi~'], ['merge-first', 'qalun~ bazzi~'], ['soft-second', 'abu-jafar ruways~ warsh~ qunbul~'], ['long-second', 'warsh~ qunbul~']]
              : [['both', KEEP], ['drop', 'abu-amr qunbul~ ruways~'], ['soft-first', 'qalun bazzi'], ['soft-second', 'abu-jafar ruways~ warsh~ qunbul~'], ['long-second', 'warsh~ qunbul~']];
        yield { at, ways, forms: sameForms(word, after, met.first) };
      }
    },
  },
  {
    id: 'meet-other', alone: true, ways: [{ id: 'both', who: 'rest' }, { id: 'soft', who: 'nafi ibn-kathir abu-amr abu-jafar ruways' }, { id: 'letter', who: 'nafi ibn-kathir abu-amr abu-jafar ruways' }],
    * find(words, next) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        const met = after && meeting(word, after);
        if (!met || met.first === met.second || (met.first === 'i' && met.second === 'u')) continue;
        const at = [word.at[0], words[i + 1]?.at[1] ?? word.at[1]];
        const who = 'nafi ibn-kathir abu-amr abu-jafar ruways';
        const part = who.split(' ').map((id) => `${id}~`).join(' ');
        const rest = after.text.replace(/^آ/, 'أَا').replace(/^[أإ][َُِ]/, '');
        const v = { a: 'َ', i: 'ِ', u: 'ُ' }[met.second];
        const letter = `${word.text} ${{ u: 'و', i: 'ي' }[met.first] ?? ''}${v}${rest}`;
        const soft = `${word.text} ${softNext[met.second]}${SOFT}${v}${rest}`;
        if (met.first === 'a') yield { at, ways: [['both', KEEP], ['soft', who]], forms: { both: pair(word, after), soft } };
        else if (met.second === 'a') yield { at, ways: [['both', KEEP], ['letter', who]], forms: { both: pair(word, after), letter } };
        else yield { at, ways: [['both', KEEP], ['soft', part], ['letter', part]], forms: { both: pair(word, after), soft, letter } };
      }
    },
  },
];
