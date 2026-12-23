/* Sounds between two others that no spelling shows: a ṣād leaning to z, a first
   vowel leaning to u, and the merged nūn of taʾmannā. */
import { isStill, plainText } from './sounds.mjs';

const ALL = /^[وف]?(?:قِيلَ|غِيضَ|جِيءَ)$/;
const DRIVEN = /^[وف]?َ?(?:حِيلَ|سِيقَ)$/;
const GRIEVED = /^سِيءَ$|^سِيئَتْ$/;
const bare = (text) => text.replace(/^[وف]َ/, '');

export const BLENDS = [
  {
    id: 'qila',
    ways: [{ id: 'i', who: 'rest' }, { id: 'blend', who: 'kisai hisham ruways' }],
    * find(words) {
      for (const word of words) {
        const text = bare(word.text);
        if (ALL.test(text)) yield { at: word.at };
        else if (DRIVEN.test(text)) yield { at: word.at, ways: [['i', 'rest'], ['blend', 'kisai ibn-amir ruways']] };
        else if (GRIEVED.test(text)) yield { at: word.at, ways: [['i', 'rest'], ['blend', 'kisai ibn-amir ruways nafi abu-jafar']] };
      }
    },
  },
  {
    id: 'sad-dal',
    ways: [{ id: 's', who: 'rest' }, { id: 'blend', who: 'hamza kisai khalaf ruways~' }],
    * find(words, next, { ref }) {
      for (const word of words) {
        const k = word.s.findIndex((sound, n) => sound.c === 'ص' && isStill(sound) && word.s[n + 1]?.c === 'د');
        if (k >= 0) yield { at: word.at, ways: ['28:23', '99:6'].includes(ref) ? [['s', 'rest'], ['blend', 'hamza kisai khalaf ruways']] : undefined };
      }
    },
  },
  {
    id: 'sirat',
    ways: [{ id: 's', who: 'rest' }, { id: 'blend', who: 'khalaf-hamza' }],
    * find(words, next, { ref }) {
      for (const word of words) {
        const plain = plainText(word.text);
        if (/صراط/.test(plain)) yield { at: word.at, ways: /الصراط/.test(plain) || ref === '1:7' ? [['s', 'rest'], ['blend', 'khalaf-hamza khallad~']] : undefined };
      }
    },
  },
  {
    id: 'tamanna',
    ways: [{ id: 'signed', who: 'rest' }, { id: 'merged', who: 'abu-jafar' }],
    * find(words, next, { ref }) { if (ref === '12:11') for (const word of words) if (/^تَأْمَن/.test(word.text)) yield { at: word.at }; },
  },
];
