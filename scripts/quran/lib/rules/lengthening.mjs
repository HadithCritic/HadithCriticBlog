/* Lengthening: a long vowel before a hamza, after a hamza, and the soft
   letters before a hamza. */
import { DISJOINED, isStill, last, opensStill, opensWithHamza, plainText } from './sounds.mjs';
import { isPronounHa } from './pronouns.mjs';

const followed = (words, i, next) => words[i + 1] ?? next;

/** Whether a word ends in a long vowel, written or not: the pronoun hāʾ after a vowel is long too. */
export function endsLong(word) {
  const end = last(word);
  if (!end || DISJOINED.has(word.text)) return false;
  if (end.long) return true;
  if (/هَٰذِهِ$/.test(word.text)) return true;
  return isPronounHa(word) && Boolean(word.s.at(-2)?.v) && !word.s.at(-2).long;
}

/* The long vowel of "O" and "these" belongs to a word of its own, though it is written with the next. */
const CALLED = /^(?:و?يا|و?ها|ه)[أؤإآ](?!م$)/;

const EITHER = 'qalun~ warsh~ abu-amr~ yaqub~ hisham~ hafs~';

/* Words after lā that are not a noun denied: the lā only joins them to what came before. */
const NO_NOUN = /^(?:وَرَبِّكَ|قَوْمُكَ|خَلْقَ|بَنُونَ|مُسْتَأْنِسِينَ|مِنَ|هُنَّ|صَدَّقَ)$/;

export const LENGTHENING = [
  {
    id: 'long-apart',
    ways: [{ id: 'two', who: `ibn-kathir abu-jafar ${EITHER}` }, { id: 'four', who: `shuba kisai khalaf ibn-dhakwan~ ${EITHER}` }, { id: 'six', who: 'hamza warsh~ ibn-dhakwan~' }],
    * find(words, next) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        if (CALLED.test(plainText(word.text)) && word.s.slice(0, 4).some((sound, k) => sound.c === 'ء' && word.s[k - 1]?.long)) yield { at: word.at, part: 'called' };
        if (after && opensWithHamza(after) && endsLong(word)) yield { at: [word.at[0], words[i + 1]?.at[1] ?? word.at[1]] };
      }
    },
  },
  {
    id: 'long-inside',
    ways: [{ id: 'four', who: 'rest -hamza' }, { id: 'six', who: 'hamza warsh~ ibn-dhakwan~' }],
    * find(words) {
      for (const word of words) {
        for (let k = 1; k < word.s.length; k += 1) {
          const called = CALLED.test(plainText(word.text)) && k <= 3;
          if (!called && word.s[k].c === 'ء' && !word.s[k].wasl && word.s[k - 1].long) yield { at: word.at, part: `h${k}` };
        }
      }
    },
  },
  {
    id: 'after-hamza',
    ways: [{ id: 'two', who: 'rest' }, { id: 'four', who: 'warsh~' }, { id: 'six', who: 'warsh~' }],
    * find(words) {
      for (const word of words) {
        const plain = plainText(word.text);
        for (let k = 0; k < word.s.length - 1; k += 1) {
          const sound = word.s[k];
          const long = word.s[k + 1];
          if (sound.c !== 'ء' || sound.wasl || !long.long || !sound.v) continue;
          /* Yuʾākhidh, and a hamza after a still sound letter in its own word, stay short. */
          if (/ؤاخذ/.test(plain) || (k > 0 && isStill(word.s[k - 1]) && !'وي'.includes(word.s[k - 1].c) && !(word.s[k - 1].c === 'ل' && (word.s[k - 2]?.wasl || word.s[k - 2]?.c === 'ل')))) continue;
          yield { at: word.at, part: `h${k}`, ...(/إسرائيل|الآن|سوآت/.test(plain) ? { note: 'disputed' } : {}) };
        }
      }
    },
  },
  {
    id: 'soft-letter',
    ways: [{ id: 'short', who: 'rest -warsh' }, { id: 'four', who: 'warsh~' }, { id: 'six', who: 'warsh~' }],
    * find(words) {
      for (const word of words) {
        const k = word.s.findIndex((sound, i) => i > 0 && sound.c === 'ء' && isStill(word.s[i - 1]) && 'وي'.includes(word.s[i - 1].c));
        if (k < 0 || /موئلا|الموءودة|سوآت/.test(plainText(word.text))) continue;
        yield { at: word.at, ways: /شَيْء|شَيْئ/.test(word.text) ? [['short', 'rest -warsh hamza~'], ['four', 'warsh~ hamza~'], ['six', 'warsh~']] : undefined };
      }
    },
  },
  {
    id: 'denial',
    ways: [{ id: 'two', who: 'rest hamza~' }, { id: 'four', who: 'hamza~' }],
    * find(words) {
      for (const [i, word] of words.entries()) {
        const after = words[i + 1];
        if (!/^(?:[وف]َ)?لَّ?ا$/.test(word.text.replace('لَّ', 'لَّ')) || !after || opensWithHamza(after) || opensStill(after)) continue;
        const end = last(after);
        if (end?.v !== 'a' || end.tan || end.long || (/^[يتن]/.test(after.text) && !/^(?:تَثْرِيبَ|تَبْدِيلَ|نَاصِرَ)$/.test(after.text)) || NO_NOUN.test(after.text)) continue;
        yield { at: [word.at[0], after.at[1]] };
      }
    },
  },
];
