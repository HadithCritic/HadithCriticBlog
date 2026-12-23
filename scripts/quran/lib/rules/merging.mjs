/* Merging: the great assimilation, of a letter that has a vowel, and the
   small, of a letter that has none. */
import { doubled, isStill, last, onset, pair, stilled } from './sounds.mjs';

const followed = (words, i, next) => words[i + 1] ?? next;

/* Letters that go into a near one, and the letters they go into. */
const INTO = {
  ق: 'ك', ك: 'ق', ج: 'تش', ش: 'س', ض: 'ش', س: 'زش', د: 'تسذشضثزصظج', ت: 'طذثظضشجسصز', ة: 'طذثظضشجسصز', ث: 'تسذشض', ذ: 'سص', ر: 'ل', ل: 'ر', ن: 'رل', م: 'ب', ب: 'م', ح: 'ع',
};

/* The tāʾ of "I" and "you" is never merged: kuntu turāban, anta tukrihu. */
const TA_OF_A_PERSON = (word) => { const s = word.s; const t = s.at(-1); const b = s.at(-2); return t.c === 'ت' && s.length > 2 && ((isStill(b) && !NOT_A_PERSON.test(word.text)) || /أُوتِيتَ$/.test(word.text)); };
/* Tāʾs after a still letter that are not of a person, and jiʾti, which some of Abū ʿAmr's routes merge. */
const NOT_A_PERSON = /(?:وَلْتَأْت|جِئْتِ$|الْمَوْت|الْبَيْت|بَيْت|السَّبْت|الْوَقْت|بِالْبَخْت)[َُِ]?$/;

/** Whether the last letter of one word goes into the first of the next. */
export function greatMerge(word, after) {
  const from = last(word);
  const to = after && !after.s[0]?.wasl ? onset(after) : null;
  if (!from || !to || !from.v || from.tan || from.dbl || from.long || !(to.v || to.dbl)) return null;
  /* The nūn of yaḥzunka is veiled before the kāf, which keeps that from merging too. */
  if (/^يَحْزُنكَ$/.test(word.text)) return null;
  const a = from.c === 'ة' ? 'ت' : from.c;
  const before = word.s.at(-2);
  const moved = Boolean(before?.v) && !before.long;
  if (a === 'ت' && from.c === 'ت' && TA_OF_A_PERSON(word)) return null;
  if (a === to.c && !'ءا'.includes(a)) return 'same';
  if (!INTO[from.c]?.includes(to.c)) return null;
  switch (from.c) {
    case 'ق': case 'ك': case 'م': return moved ? 'near' : null;
    case 'ب': return /يُعَذِّبُ$/.test(word.text) && /^م[ََ]/.test(after.text) ? 'near' : null;
    case 'س': return /النُّفُوسُ$|الرَّأْسُ$/.test(word.text) ? 'near' : null;
    case 'ض': return /لِبَعْضِ$/.test(word.text) ? 'near' : null;
    case 'ح': return /زُحْزِحَ$/.test(word.text) ? 'near' : null;
    case 'ن': return moved || (/نَحْنُ$/.test(word.text) && to.c === 'ل') ? 'near' : null;
    case 'د': return from.v === 'a' && !moved && to.c !== 'ت' ? null : 'near';
    case 'ر': case 'ل': return from.v === 'a' && !moved && !/^(?:[وف]َ)?قَالَ$/.test(word.text) ? null : 'near';
    default: return 'near';
  }
}


/* Places al-Nashr says Abū ʿAmr's routes are divided over even where they merge. */
const DISPUTED = new Set(['2:83 الزَّكَاةَ', '62:5 التَّوْرَاةَ', '4:102 وَلْتَأْتِ', '19:27 جِئْتِ', '17:26 وَآتِ', '30:38 فَآتِ', '3:85 يَبْتَغِ', '12:9 يَخْلُ', '40:28 يَكُ', '19:4 الرَّأْسُ']);
const isDisputed = (ref, word, after) => DISPUTED.has(`${ref} ${word.text}`) || (/^آلَ?$/.test(word.text.replace(/[ُِ]$/, '')) && after.text.startsWith('لُوط')) || (/^[وف]?َ?هُوَ$/.test(word.text) && onset(after).c === 'و');

/* Where others merge a letter with its vowel together with Abū ʿAmr, or instead. */
const TOGETHER = {
  '4:36 وَالصَّاحِبِ': 'abu-amr~ yaqub', '20:33 نُسَبِّحَكَ': 'abu-amr~ ruways rawh~', '20:34 وَنَذْكُرَكَ': 'abu-amr~ ruways rawh~', '20:35 إِنَّكَ': 'abu-amr~ ruways rawh~', '23:101 أَنسَابَ': 'abu-amr~ ruways rawh~',
  '37:1 وَالصَّافَّاتِ': 'abu-amr~ yaqub~ hamza', '37:2 فَالزَّاجِرَاتِ': 'abu-amr~ yaqub~ hamza', '37:3 فَالتَّالِيَاتِ': 'abu-amr~ yaqub~ hamza', '51:1 وَالذَّارِيَاتِ': 'abu-amr~ yaqub~ hamza',
  '77:5 فَالْمُلْقِيَاتِ': 'abu-amr~ yaqub~ khallad~', '100:3 فَالْمُغِيرَاتِ': 'abu-amr~ yaqub~ khallad~', '4:81 بَيَّتَ': 'abu-amr hamza yaqub~',
};
const KEEPERS = { hamza: '-hamza', 'abu-amr': '-abu-amr', yaqub: '-yaqub', ruways: '-ruways' };
const keepers = (who) => ['rest', ...who.split(' ').map((id) => KEEPERS[id]).filter(Boolean)].join(' ');

/* Within one word: the qāf before "you" (khalaqakum), and two places with a doubled kāf. */
function mergedInside(word) {
  const k = word.s.findIndex((sound, i) => i > 1 && sound.c === 'ك' && sound.v === 'u' && word.s[i - 1].c === 'ق' && word.s[i - 1].v && !word.s[i - 1].dbl && word.s[i - 2].v && !word.s[i - 2].long && 'من'.includes(word.s[i + 1]?.c));
  if (k > 0) return k;
  return /^(?:مَنَاسِكَكُمْ|سَلَكَكُمْ)$/.test(word.text) ? word.s.length - 2 : -1;
}

/** Everyone who is not named without a mark: those marked "some" stay on both sides. */
const keepersOf = (who) => ['rest', ...who.split(' ').filter((name) => !name.endsWith('~')).map((name) => `-${name}`)].join(' ');

const SMALL = (id, { opens, into }) => ({
  id,
  ways: [{ id: 'apart', who: 'rest' }, { id: 'merged', who: 'abu-amr' }],
  * find(words, next, { ref }) {
    for (const [i, word] of words.entries()) {
      const after = followed(words, i, next);
      if (!after || after.s[0]?.wasl || !isStill(last(word)) || !opens(word)) continue;
      const found = into(onset(after).c, word, after, ref);
      if (!found) continue;
      const [who, kept = keepersOf(who)] = [found].flat();
      const { at, form } = pair(words, i, after, stilled(word.text), doubled(after.text));
      yield { at, ways: [['apart', kept], ['merged', who]], forms: { merged: form } };
    }
  },
});
const letters = (table) => (c) => Object.entries(table).find(([held]) => held.includes(c))?.[1];
const exactly = (pattern) => (word) => pattern.test(word.text);

export const MERGING = [
  {
    id: 'great',
    ways: [{ id: 'apart', who: 'rest' }, { id: 'merged', who: 'abu-amr~ yaqub~' }],
    * find(words, next, { ref }) {
      for (const [i, word] of words.entries()) {
        const after = followed(words, i, next);
        if (after && greatMerge(word, after)) {
          const who = TOGETHER[`${ref} ${word.text}`];
          const { at, form } = pair(words, i, after, stilled(word.text), doubled(after.text));
          yield { at, forms: { merged: form }, ...(who ? { ways: [['apart', keepers(who)], ['merged', who]] } : {}), ...(isDisputed(ref, word, after) ? { note: 'disputed' } : {}) };
        }
        /* Al-lāy yaʾisna, for those who read a still yāʾ in it. */
        if (/^[و]?َ?اللَّا(?:ئِ)?ي$/.test(word.text) && after?.text.startsWith('يَئِسْنَ')) yield { at: [word.at[0], after.at[1]], ways: [['apart', 'abu-amr~ bazzi~'], ['merged', 'abu-amr~ bazzi~']], forms: { merged: `${word.text.replace('ئِي', 'ي')} ${doubled(after.text)}` } };
      }
    },
  },
  {
    id: 'great-inside',
    ways: [{ id: 'apart', who: 'rest' }, { id: 'merged', who: 'abu-amr~ yaqub~' }],
    * find(words) {
      for (const word of words) {
        const k = mergedInside(word);
        /* Bi-wariqikum has no letter with a vowel before its qāf as Abū ʿAmr reads it. */
        if (k < 0 || word.text.startsWith('بِوَرِق')) continue;
        const [, from] = word.s[k - 1].at;
        const text = word.text.replace(/\u0651([\u064b-\u0650])/g, '$1\u0651');
        yield { at: word.at, forms: { merged: stilled(text.slice(0, from)) + doubled(text.slice(from)) }, ...(word.s[k + 1].c === 'ن' ? { note: 'disputed' } : {}) };
      }
    },
  },
  {
    /* Two that Yaʿqūb merges only when going on. A recitation that starts from the word sounds both letters. */
    id: 'great-yaqub',
    ways: [{ id: 'apart', who: 'rest' }, { id: 'merged', who: 'yaqub>' }],
    * find(words, next, { ref }) {
      for (const [i, word] of words.entries()) {
        const who = { '53:55 تَتَمَارَىٰ': 'yaqub>', '34:46 تَتَفَكَّرُوا': 'ruways>' }[`${ref} ${word.text}`];
        if (who) yield { at: [words[i - 1].at[0], word.at[1]], ways: [['apart', who === 'yaqub>' ? 'rest -yaqub yaqub^' : 'rest -ruways ruways^'], ['merged', who]], forms: { merged: `${words[i - 1].text} ${doubled(word.text.slice(2))}` } };
      }
    },
  },
  SMALL('idh', { opens: exactly(/^(?:[وف]َ)?إِذْ?$/), into: letters({ ت: 'abu-amr hisham hamza kisai khalaf', د: 'abu-amr hisham hamza kisai khalaf ibn-dhakwan~', سصز: 'abu-amr hisham kisai khallad', ج: 'abu-amr hisham' }) }),
  SMALL('qad', {
    opens: exactly(/^(?:[وف]َ)?(?:لَ)?قَدْ?$/),
    into: (c, word, after, ref) => (ref === '38:24' && c === 'ظ' ? 'abu-amr hamza kisai khalaf ibn-dhakwan warsh hisham~' : letters({ ضظ: 'abu-amr hamza kisai khalaf hisham ibn-dhakwan warsh', ذ: 'abu-amr hamza kisai khalaf hisham ibn-dhakwan', ز: 'abu-amr hamza kisai khalaf hisham ibn-dhakwan~', جشسص: 'abu-amr hamza kisai khalaf hisham' })(c)),
  }),
  SMALL('ta', {
    opens: (word) => last(word).c === 'ت' && word.s.length > 2 && word.s.at(-2).c !== 'ن',
    into: (c, word, after, ref) => {
      if (ref === '22:40') return c === 'ص' ? 'abu-amr hamza kisai khalaf ibn-dhakwan hisham~' : null;
      if (ref === '2:261') return 'abu-amr hamza kisai khalaf hisham~ ibn-dhakwan~';
      return letters({ ث: 'abu-amr hamza kisai hisham ibn-dhakwan~', ظ: 'abu-amr hamza kisai khalaf ibn-amir warsh~', ص: 'abu-amr hamza kisai khalaf ibn-amir', سجز: 'abu-amr hamza kisai khalaf hisham~' })(c);
    },
  }),
  SMALL('hal-bal', {
    opens: exactly(/^(?:[وف]َ|أَفَ)?[هب]َلْ?$/),
    into: (c, word, after, ref) => {
      if (/^تَرَىٰ$/.test(after.text)) return 'kisai hamza hisham abu-amr';
      if (ref === '13:16' && after.text.startsWith('تَسْتَوِي')) return 'kisai hamza hisham~';
      return letters({ تثس: 'kisai hamza hisham', ط: 'kisai hisham hamza~', زظ: 'kisai hisham', ضن: 'kisai' })(c);
    },
  }),
  SMALL('ba-fa', { opens: (word) => last(word).c === 'ب', into: (c) => (c === 'ف' ? 'abu-amr kisai hisham~ khallad~' : null) }),
  SMALL('ba-mim', {
    opens: (word) => last(word).c === 'ب',
    into: (c, word) => (c !== 'م' ? null : word.text.startsWith('ارْكَب') ? 'abu-amr kisai yaqub ibn-kathir~ asim~ qalun~ khallad~' : /يُعَذِّب/.test(word.text) ? 'abu-amr kisai khalaf ibn-kathir~ hamza~ qalun~' : null),
  }),
  SMALL('fa-ba', { opens: (word) => last(word).c === 'ف', into: (c) => (c === 'ب' ? 'kisai' : null) }),
  SMALL('ra-lam', { opens: (word) => last(word).c === 'ر', into: (c) => (c === 'ل' ? 'susi duri-amr~' : null) }),
  SMALL('lam-dhal', { opens: exactly(/^(?:وَمَن )?يَفْعَلْ$/), into: (c) => (c === 'ذ' ? 'abu-al-harith' : null) }),
  SMALL('dal-tha', { opens: exactly(/^يُرِدْ$/), into: (c) => (c === 'ث' ? 'abu-amr ibn-amir hamza kisai khalaf' : null) }),
  SMALL('tha-dhal', { opens: exactly(/^يَلْهَثْ?$/), into: (c) => (c === 'ذ' ? ['rest nafi~ ibn-kathir~ abu-jafar~ asim~ hisham~', 'nafi~ ibn-kathir~ abu-jafar~ asim~ hisham~'] : null) }),
  {
    /* A letter with no vowel before the tāʾ of a person, inside one word. */
    id: 'before-ta',
    ways: [{ id: 'apart', who: 'rest' }, { id: 'merged', who: 'abu-amr' }],
    * find(words) {
      for (const word of words) {
        const k = word.s.findIndex((sound, i) => i > 0 && sound.c === 'ت' && sound.v && isStill(word.s[i - 1]) && 'ذث'.includes(word.s[i - 1].c));
        if (k < 0) continue;
        const who = [
          [/خَذْ?ت/, 'rest -ibn-kathir -hafs ruways~', 'ibn-kathir hafs ruways~'], [/نَبَذْ?ت/, 'abu-amr hamza kisai khalaf hisham~'], [/عُذْ?ت/, 'abu-amr hamza kisai abu-jafar khalaf hisham~'],
          [/لَبِثْ?ت/, 'abu-amr ibn-amir hamza kisai abu-jafar'], [/أُورِثْ?ت/, 'abu-amr hamza kisai hisham ibn-dhakwan~'],
        ].find(([pattern]) => pattern.test(word.text));
        if (!who) continue;
        const text = word.text.replace(/\u0651([\u064b-\u0650])/g, '$1\u0651');
        const from = word.s[k].at[0];
        yield { at: word.at, ways: [['apart', who[2] ?? keepersOf(who[1])], ['merged', who[1]]], forms: { apart: `${text.slice(0, from).replace(/\u0652$/, '')}\u0652${text.slice(from).replace(/^(..)\u0651/, '$1')}`, merged: stilled(text.slice(0, from)) + doubled(text.slice(from)) } };
      }
    },
  },
  {
    /* The letters that open a surah, with the word or the letter after them. */
    id: 'letters',
    ways: [{ id: 'apart', who: 'rest' }, { id: 'merged', who: 'kisai' }],
    * find(words, next, { ref }) {
      const found = {
        '19:1': ['rest -abu-amr -ibn-amir -hamza -kisai -khalaf', 'abu-amr ibn-amir hamza kisai khalaf'],
        '36:1': ['abu-amr hamza abu-jafar qunbul nafi~ asim~ bazzi~ ibn-dhakwan~', 'kisai yaqub khalaf hisham nafi~ asim~ bazzi~ ibn-dhakwan~'],
        '68:1': ['abu-amr hamza abu-jafar qunbul qalun warsh~ asim~ bazzi~ ibn-dhakwan~', 'kisai yaqub khalaf hisham warsh~ asim~ bazzi~ ibn-dhakwan~'],
        '26:1': ['hamza abu-jafar', 'rest -hamza -abu-jafar'], '28:1': ['hamza abu-jafar', 'rest -hamza -abu-jafar'],
      }[ref];
      if (found) yield { at: words[0].at, ways: [['apart', found[0]], ['merged', found[1]]] };
    },
  },
  {
    /* Two places where the readers as a whole are reported both ways. */
    id: 'all-divided',
    ways: [{ id: 'apart', who: 'every~' }, { id: 'merged', who: 'every~' }],
    * find(words, next, { ref }) {
      for (const word of words) {
        if (ref === '77:20' && word.text.startsWith('نَخْلُق')) yield { at: word.at, note: 'trace' };
        if (ref === '69:28' && word.text === 'مَالِيَهْ') yield { at: word.at, ways: [['apart', 'every~ -hamza -yaqub'], ['merged', 'every~ -hamza -yaqub']], note: 'halt' };
      }
    },
  },
];
