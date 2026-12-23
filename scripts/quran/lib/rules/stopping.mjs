/* How the readers stop on a word: by the written text, or against it. Each rule
   holds for pausing only. */
import { hasOpenTa } from './inclined.mjs';

const plain = { id: 'plain', who: 'rest' };

const withHa = (text) => `${text}هْ`;

/**
 * A rule for certain words, wherever they stand or in certain verses only.
 * @param {string} who the readers of the second way
 * @param {(text: string) => string} write how the second way is written
 */
const words = (id, way, who, pattern, write, where) => ({
  id,
  alone: true,
  when: 'stop',
  ways: [plain, { id: way, who }],
  * find(list, next, { ref }) {
    if (where && !where.has(ref)) return;
    const said = where?.get?.(ref);
    for (const word of list) if (pattern.test(word.text) && !(ref === '36:23' && /تُغْنِ/.test(word.text))) yield { at: word.at, ways: said ? [['plain', 'rest'], [way, said]] : undefined, forms: write ? { [way]: write(word.text) } : {} };
  },
});
const at = (...entries) => new Map(entries.flatMap(([refs, who]) => refs.split(' ').map((ref) => [ref, who])));

const asHa = (text) => text.replace(/[تة][\u064b-\u0652]*$/, 'ه');

export const STOPPING = [
  {
    id: 'open-ta',
    when: 'stop',
    alone: true,
    ways: [{ id: 't', who: 'rest' }, { id: 'h', who: 'ibn-kathir abu-amr kisai yaqub' }],
    * find(list, next, { ref }) {
      for (const word of list) {
        if (hasOpenTa(word, ref)) yield { at: word.at, forms: { h: asHa(word.text) } };
        else if (ref === '4:90' && /^حَصِرَةً$/.test(word.text)) yield { at: word.at, ways: [['h', 'yaqub~'], ['t', 'yaqub~']], forms: { h: asHa(word.text) } };
      }
    },
  },
  words('abati', 'h', 'ibn-kathir ibn-amir abu-jafar yaqub', /أَبَت[ِ َ]$/, asHa),
  words('hayhata', 'h', 'kisai bazzi qunbul~', /^هَيْهَات/, asHa),
  words('mardat', 'h', 'kisai', /^مَرْضَات[َِ]$|^وَّ?لَاتَ$|^اللَّاتَ$|^ذَاتَ$/, asHa, at(['2:207 2:265 4:114 66:1 38:3 53:19 27:60'])),
  words('asking', 'h', 'yaqub~ bazzi~', /^(?:فَ)?(?:لِمَ|بِمَ)$|^فِيمَ$|^عَمَّ$|^مِمَّ$/, withHa),
  words('huwa-stop', 'h', 'yaqub', /^(?:[وفلأ]َ)*(?:ه[ُْ]وَ|ه[ِْ]يَ)$(?<!^لَهْوَ)/, withHa),
  words('hunna', 'h', 'yaqub~', /ه[ُِ]نَّ$/, withHa),
  words('ilayya', 'h', 'yaqub~', /(?:عَلَ|إِلَ|لَدَ|يَدَ|وَالِدَ|ابْنَتَ)يَّ$|مُصْرِخِيَّ$|بَنِيَّ$/, withHa),
  words('thamma', 'h', 'ruways~', /^فَثَمَّ$|^ثَمَّ$|^يَا وَيْلَتَىٰ?$|وَيْلَتَىٰ?$|أَسَفَىٰ?$|حَسْرَتَىٰ?$/, withHa),
  {
    /* The hāʾ of silence that is written: some drop it when they go on. */
    id: 'written-ha',
    ways: [{ id: 'kept', who: 'rest' }, { id: 'dropped', who: 'yaqub' }, { id: 'i', who: '' }, { id: 'ii', who: '' }],
    * find(list, next, { ref }) {
      const who = WRITTEN_HA.get(ref);
      if (!who) return;
      for (const word of list) {
        if (!/^(?:يَتَسَنَّهْ|اقْتَدِهْ|كِتَابِيَهْ|حِسَابِيَهْ|مَالِيَهْ|سُلْطَانِيَهْ|هِيَهْ)$/.test(word.text)) continue;
        const deep = ref === '6:90';
        yield {
          at: word.at,
          ways: deep ? [['kept', 'rest'], ['dropped', who], ['i', 'hisham ibn-dhakwan~'], ['ii', 'ibn-dhakwan~']] : [['kept', 'rest'], ['dropped', who]],
          forms: { kept: word.text, dropped: word.text.replace(/هْ$/, ''), ...(deep ? { i: 'اقْتَدِهِ', ii: 'اقْتَدِهِۦ' } : {}) },
        };
      }
    },
  },
  words('hadin', 'ya', 'ibn-kathir', /^(?:هَادٍ|وَاقٍ|وَالٍ|بَاقٍ)$/, (text) => text.replace(/ٍ$/, 'ِي')),
  words('ya-before-still', 'ya', 'yaqub', /^(?:يُؤْتِ|وَاخْشَوْنِ|يَقْضِ|نُنْ?جِ|نُنَجِّ|بِالْوَادِ|وَادِ|الْوَادِ|لَهَادِ|بِهَادِ|بِهَادِي|تَهْدِي|يُرِدْنِ|صَالِ|يُنَادِ|تُغْنِ|الْجَوَارِ)$/, (text) => (/ي$/.test(text) ? text : `${text}ي`), at(
    ['2:269 4:146 5:3 6:57 10:103 20:12 79:16 28:30 22:54 36:23 37:163 54:5 55:24 81:16'],
    ['27:18', 'yaqub kisai'],
    ['30:53', 'yaqub kisai~ hamza~'],
    ['50:41', 'yaqub ibn-kathir~'],
  )),
  words('ayyuha', 'a', 'abu-amr kisai yaqub', /^أَيُّهَ$|^أَيُّهُ$/, (text) => text.replace(/[َُ]$/, 'َا'), at(['24:31 43:49 55:31'])),
  words('kaayyin', 'ya', 'abu-amr yaqub', /كَأَيِّنْ?$/, (text) => text.replace(/نْ?$/, '')),
  {
    id: 'mali',
    when: 'stop',
    ways: [{ id: 'lam', who: 'every' }, { id: 'ma', who: 'every' }],
    * find(list, next, { ref }) {
      if (!['4:78', '18:49', '25:7', '70:36'].includes(ref)) return;
      for (const word of list) if (/^(?:فَ)?مَالِ$/.test(word.text)) yield { at: word.at, ways: [['lam', 'every~'], ['ma', 'every~']], forms: { ma: word.text.replace(/لِ$/, '') } };
    },
  },
  {
    id: 'ayyan-ma',
    when: 'stop',
    ways: [{ id: 'ma', who: 'every' }, { id: 'ayyan', who: 'every' }],
    * find(list, next, { ref }) {
      if (ref !== '17:110') return;
      const i = list.findIndex((word) => /^أَيًّا$/.test(word.text));
      if (i >= 0) yield { at: [list[i].at[0], list[i + 1].at[1]], ways: [['ma', 'every~'], ['ayyan', 'every~']], forms: { ma: `${list[i].text} ${list[i + 1].text}`, ayyan: list[i].text } };
    },
  },
  {
    id: 'waykaanna',
    when: 'stop',
    ways: [{ id: 'whole', who: 'rest' }, { id: 'way', who: 'kisai~' }, { id: 'wayka', who: 'abu-amr~' }],
    * find(list) {
      for (const word of list) if (/^وَيْكَأَنَّ/.test(word.text)) yield { at: word.at, forms: { way: 'وَيْ', wayka: 'وَيْكَ' } };
    },
  },
];

const WRITTEN_HA = at(
  ['2:259 6:90', 'hamza kisai yaqub khalaf'],
  ['69:19 69:20 69:25 69:26', 'yaqub'],
  ['69:28 69:29 101:10', 'hamza yaqub'],
);
