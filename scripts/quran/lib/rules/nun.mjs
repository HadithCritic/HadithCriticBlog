/* A still nūn or tanwīn before the letters over which the readers differ. */
import { isStill, last, onset, opensWithWasl } from './sounds.mjs';

/** A word that ends in a sounded n: a nūn with no vowel, or tanwīn. */
const endsInNun = (word) => { const end = last(word); return Boolean(end) && (end.tan || (end.c === 'ن' && isStill(end) && word.s.length > 1)); };

function * joined(words, next, letters) {
  for (const [i, word] of words.entries()) {
    const after = words[i + 1] ?? next;
    /* Before a waṣl alif the nūn takes a vowel and is not merged. */
    if (after && !opensWithWasl(after) && endsInNun(word) && letters.includes(onset(after)?.c)) yield word;
  }
}

/* The three over which Abū Jaʿfar's own transmitters are divided. */
const HIDDEN_BY_SOME = new Set(['17:51', '4:135', '5:3']);

export const NUN = [
  {
    id: 'nun-lam-ra',
    ways: [{ id: 'plain', who: 'rest' }, { id: 'nasal', who: 'nafi~ abu-jafar~ ibn-kathir~ abu-amr~ yaqub~ ibn-amir~ hafs~' }],
    * find(words, next, { ref }) {
      /* At 75:27 Ḥafṣ pauses on the nūn and does not merge it. */
      for (const word of joined(words, next, 'لر')) yield { at: word.at, ways: ref === '75:27' ? [['plain', 'rest'], ['nasal', 'nafi~ abu-jafar~ ibn-kathir~ abu-amr~ yaqub~ ibn-amir~']] : undefined };
    },
  },
  {
    id: 'nun-waw',
    ways: [{ id: 'nasal', who: 'rest' }, { id: 'plain', who: 'khalaf-hamza' }],
    * find(words, next) { for (const word of joined(words, next, 'و')) yield { at: word.at }; },
  },
  {
    id: 'nun-ya',
    ways: [{ id: 'nasal', who: 'rest' }, { id: 'plain', who: 'khalaf-hamza duri-kisai~' }],
    * find(words, next) { for (const word of joined(words, next, 'ي')) yield { at: word.at }; },
  },
  {
    id: 'nun-ghayn-kha',
    ways: [{ id: 'clear', who: 'rest' }, { id: 'hidden', who: 'abu-jafar' }],
    * find(words, next, { ref }) {
      for (const word of joined(words, next, 'غخ')) yield { at: word.at, ways: ref === '4:135' && /يَكُنْ/.test(word.text) ? [['clear', 'rest'], ['hidden', 'abu-jafar~']] : undefined };
      if (!HIDDEN_BY_SOME.has(ref)) return;
      for (const word of words) {
        if (word.s.some((sound, k) => sound.c === 'ن' && isStill(sound) && 'غخ'.includes(word.s[k + 1]?.c))) yield { at: word.at, ways: [['clear', 'rest'], ['hidden', 'abu-jafar~']] };
      }
    },
  },
];
