/* The light rāʾ and the heavy lām of Warsh by the route of al-Azraq. */
import { isStill, opensWithWasl, plainText } from './sounds.mjs';
import { yaAlif } from './inclined.mjs';

const RAISED = new Set([...'خصضغطقظ']);
const FOREIGN = /إِبْرَاهِيم|إِبْرَاهَام|عِمْرَان|إِسْرَائِيل/;
/* Words over which the routes of al-Azraq are divided, by al-Nashr's list. */
const DISPUTED = /إِرَمَ|سِرَاعًا|ذِرَاع|افْتِرَاءً|مِرَاءً|سَاحِرَانِ|تَنتَصِرَانِ|طَهِّرَا|حَيْرَانَ|وِزْرَ(?:كَ|$)|ذِكْرَكَ$|إِجْرَامِي|حِذْرَ(?:كُمْ|هُمْ)|لَعِبْرَةً|كِبْرَهُ|الْإِشْرَاقِ|حَصِرَتْ|عِشْرُونَ|كِبْرٌ/;
const isDisputed = (word, ref) => (/^عَشِيرَ|^وَعَشِيرَ/.test(word.text) ? ref === '9:24' : /وِزْرَكَ|ذِكْرَكَ/.test(word.text) ? ref.startsWith('94:') : /^وِزْرَ$/.test(word.text) || DISPUTED.test(word.text));

/** Whether the letter at `k` opens its word, but for a preposition or a conjunction. */
const afterPrefix = (s, k) => 'بل'.includes(s[k - 1].c) && s.slice(0, k - 1).every((sound) => 'وفء'.includes(sound.c) && sound.v === 'a');

/** What makes the rāʾ at `k` light: an i or a yāʾ before it, or null. */
function cause({ s, text }, k) {
  const before = s[k - 1];
  const far = s[k - 2];
  /* The lām of "the" is merged into the rāʾ, and what comes before it is a preposition. */
  if (!before || before.wasl || (s[k].dbl && before.c === 'ل' && isStill(before))) return null;
  const later = s.slice(k + 1);
  if (before.c === 'ي' && (before.long || isStill(before))) return later.some((sound) => sound.c === 'ر') ? null : 'ya';
  const near = before.v === 'i' && !before.tan;
  const across = isStill(before) && far?.v === 'i' && !far.wasl && (!RAISED.has(before.c) || before.c === 'خ');
  if (!near && !across) return null;
  if (near && afterPrefix(s, k)) return null;
  if (FOREIGN.test(text) || later.some((sound) => sound.c === 'ر')) return null;
  if (later.some((sound) => RAISED.has(sound.c)) && !/إِشْرَاق/.test(text)) return null;
  return near ? 'near' : 'across';
}

const RA = [{ id: 'heavy', who: 'rest' }, { id: 'light', who: 'warsh~' }];

export const HEAVY_LIGHT = [
  {
    id: 'light-ra',
    ways: RA,
    * find(words, next, { ref }) {
      for (const word of words) {
        const { s } = word;
        const leaning = yaAlif(word);
        for (let k = 1; k < s.length; k += 1) {
          if (s[k].c !== 'ر' || !['a', 'u'].includes(s[k].v) || k === leaning) continue;
          const why = cause(word, k);
          if (!why) continue;
          const tanwin = s[k].tan && s[k].v === 'a' ? (why === 'across' ? 'six' : 'tanwin') : null;
          yield { at: word.at, part: `r${k}`, note: isDisputed(word, ref) ? 'disputed' : tanwin ?? (s[k].v === 'u' ? 'u' : undefined) };
        }
        if (ref === '77:32' && word.text === 'بِشَرَرٍ') yield { at: word.at, note: 'disputed' };
        if (ref === '26:63' && /^فِرْقٍ$/.test(word.text)) yield { at: word.at, ways: [['heavy', 'every~'], ['light', 'every~']], note: 'firq' };
      }
    },
  },
  {
    id: 'heavy-lam',
    ways: [{ id: 'light', who: 'rest' }, { id: 'heavy', who: 'warsh~' }],
    * find(words) {
      for (const word of words) {
        const { s } = word;
        for (let k = 1; k < s.length; k += 1) {
          if (s[k].c !== 'ل') continue;
          const apart = s[k - 1].c === 'ا' && s[k - 1].long;
          const before = apart ? s[k - 2] : s[k - 1];
          if (/صَلْصَالٍ/.test(word.text) && k === 1) { yield { at: word.at, note: 'salsal' }; continue; }
          if (s[k].v !== 'a' || !before || !'صطظ'.includes(before.c) || !(before.v === 'a' || (isStill(before) && !apart))) continue;
          const note = apart ? 'alif' : k === yaAlif(word) ? 'inclined' : before.c === 'ص' ? undefined : 'after-ta';
          yield { at: word.at, part: `l${k}`, note };
        }
      }
    },
  },
  {
    /* The lām of God's name after a rāʾ that al-Sūsī inclines. */
    id: 'lam-of-allah',
    ways: [{ id: 'heavy', who: 'rest' }, { id: 'light', who: 'susi~' }],
    * find(words) {
      for (const [i, word] of words.entries()) {
        if (/^اللَّه/.test(word.text) && i > 0 && opensWithWasl(word) && /رَى$/.test(words[i - 1].text) && plainText(words[i - 1].text).endsWith('رى')) yield { at: [words[i - 1].at[0], word.at[1]] };
      }
    },
  },
];
