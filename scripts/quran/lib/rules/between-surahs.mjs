/* What is said between one surah and the next. These places stand before the
   first word of a surah. */

const opens = (ref) => (ref.endsWith(':1') ? Number(ref.split(':')[0]) : 0);
/* Where some who otherwise join or pause part the surahs more clearly. */
const FOUR = new Set([75, 83, 90, 104]);

export const BETWEEN = [
  {
    id: 'basmala',
    before: true,
    ways: [
      { id: 'basmala', who: 'ibn-kathir asim kisai abu-jafar qalun warsh~ abu-amr~ ibn-amir~ yaqub~' },
      { id: 'joined', who: 'hamza khalaf~ warsh~ abu-amr~ ibn-amir~ yaqub~' },
      { id: 'pause', who: 'khalaf~ warsh~ abu-amr~ ibn-amir~ yaqub~' },
    ],
    * find(words, next, { ref }) {
      const surah = opens(ref);
      if (surah > 1 && surah !== 9) yield { at: [1, 1], note: FOUR.has(surah) ? 'four' : undefined };
    },
  },
  {
    id: 'takbir',
    before: true,
    ways: [{ id: 'none', who: 'rest' }, { id: 'takbir', who: 'bazzi qunbul~ susi~' }],
    * find(words, next, { ref }) {
      const surah = opens(ref);
      /* The transmissions from al-Sūsī begin at 94. */
      if (surah === 93) yield { at: [1, 1], ways: [['none', 'rest'], ['takbir', 'bazzi~ qunbul~']] };
      if (surah > 93) yield { at: [1, 1] };
    },
  },
];
