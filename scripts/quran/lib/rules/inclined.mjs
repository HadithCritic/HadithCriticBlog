/* Inclined vowels: ā leaning toward ī (imāla), fully or halfway. */
import { isStill, opensWithWasl, plainText } from './sounds.mjs';
import { YA_WORDS } from './ya-words.mjs';

const FULL_MARK = '\u06ea';
const HALF_MARK = '\u06ed';

const followed = (words, i, next) => words[i + 1] ?? next;
const ordered = (text) => text.replace(/\u0651([\u064b-\u0650])/g, '$1\u0651');
/** The word with the vowel of the letter at `index` leaning. */
function lean(word, index, mark) {
  const text = ordered(word.text);
  const [from, to] = word.s[index].at;
  return text.slice(0, from) + text.slice(from, to).replace(/[\u064b\u064e]/, mark) + text.slice(to);
}
const forms = (word, index) => ({ between: lean(word, index, HALF_MARK), inclined: lean(word, index, FULL_MARK) });
const PLAIN_WAYS = [{ id: 'open', who: 'rest' }, { id: 'between', who: 'warsh~' }, { id: 'inclined', who: 'hamza kisai khalaf' }];
/** The three ways as notation. The open vowel is left to the rest unless its readers are named. */
const ways = (inclined, between = 'warsh~', open = 'rest') => [['open', open], ['between', between], ['inclined', inclined]].filter(([, who]) => who);

/* ---- The alif that comes from a yāʾ ---- */

const PARTICLES = /^[وفبل]*(?:أ?على|إلى|حتى|لدى)$/;
const SUFFIX = /ا(?:ه|ها|هم|هما|هن|ك|كم|كما|نا|ني|ن|ي|تي|ته|ت|ة)$/;
/** The letter before the alif that ends a word, or that ends it before a suffix. */
function lastAlif(word) {
  const after = SUFFIX.exec(plainText(word.text))?.[0] ?? 'ا';
  const back = after.split('ا').length - 1;
  const alifs = word.s.map((sound, k) => (sound.c === 'ا' && sound.long && !sound.small ? k : -1)).filter((k) => k > 0);
  return (alifs.at(-back) ?? 0) - 1;
}

/** Where the alif is: the index of the letter before it, or -1. */
export function yaAlif(word) {
  const plain = plainText(word.text);
  if (/ى$/.test(plain)) {
    if ((PARTICLES.test(plain) && !/أَعْلَى/.test(word.text)) || /^زَكَىٰ$/.test(word.text)) return -1;
    const { s } = word;
    return s.at(-1).long ? s.length - 2 : s.length - 1;
  }
  if (!YA_WORDS.has(plain) && !YA_WORDS.has(plain.replace(/^[وف]/, ''))) return -1;
  return lastAlif(word);
}

const HEADS = new Set([20, 53, 70, 75, 79, 80, 87, 91, 92, 93, 96]);
/* Ends of verses in the count of Medina or Basra that the printed text does not number. */
const MORE_HEADS = new Set(['20:123 هُدًى', '20:131 الدُّنْيَا', '53:29 الدُّنْيَا']);

/* Feminine words on the patterns faʿlā, fiʿlā and fuʿlā, with Mūsā, ʿĪsā and Yaḥyā. */
const FEMININE = /^[وفبلكأ]*(?:ال|ل)?(?:دنيا|قربى|موسى|عيسى|أنثى|حسنى|وسطى|عليا|سفلى|وثقى|سوأى|رجعى|عقبى|عقباها|طوبى|قصوى|مثلى|أولى|أولاهم|أولاهما|موتى|قتلى|مرضى|شتى|تقوى|تقواهم|تقواها|نجوى|نجواهم|نجواكم|سلوى|دعواهم|صرعى|إحدى|إحداهما|إحداهن|سيماهم|ضيزى|زلفى|طغواها|سقياها|رؤيا|رؤياك|رؤياي)$/;
const isFeminine = (word, ref) => (FEMININE.test(plainText(word.text)) && !/أَوْلَى/.test(word.text)) || (/يَحْيَىٰ/.test(word.text) && !/^(?:20:74|87:13|8:42)$/.test(ref));

/* Words that al-Kisāʾī inclines without Ḥamza and Khalaf. */
const KISAI_ONLY = /^(?:[ف]?أحيا|[ف]?أحياكم|أحياهم|أحياها|تلاها|دحاها|طحاها|سجى|هدان|محياهم|وآتاني|آتاني|آتان|أنسانيه)$/;
/* …and those whose alif is not in the list above, being Kisāʾī's alone. */
const KISAI_MORE = /^(?:(?:و|ل)?خطايا(?:كم|هم|نا)?|(?:ل)?مرضات(?:ي)?|تقاته|عصاني|وأوصاني|فأحياكم|فأحيا|أحياكم|أحياهم|أحياها|محياهم)$/;
/* …and those of al-Dūrī from al-Kisāʾī. */
const DURI_MORE = /^(?:هداي|مثواي|ومحياي)$/;

const oneOf = (table, ref, text) => table.find(([at, pattern]) => (!at || at === ref) && pattern.test(text))?.[2];
/* Single words where others join, or readers differ from the rule. */
const SINGLE = [
  ['10:16', /أَدْرَا/, ['hamza kisai khalaf abu-amr shuba ibn-dhakwan~']],
  [null, /أَدْرَا/, ['hamza kisai khalaf abu-amr shuba~ ibn-dhakwan~']],
  ['11:41', /مَجْرَاهَا|مُجْرَاهَا/, ['hamza kisai khalaf abu-amr hafs ibn-dhakwan~']],
  ['12:19', /بُشْرَا/, ['hamza kisai khalaf abu-amr~ shuba~ ibn-dhakwan~', 'warsh~ abu-amr~', 'rest abu-amr~']],
  ['12:19', /بُشْرَى/, ['hamza kisai khalaf shuba~']],
  ['8:17', /رَمَى/, ['hamza kisai khalaf shuba~']],
  ['12:88', /مُزْجَا/, ['hamza kisai khalaf ibn-dhakwan~']],
  ['16:1', /أَتَى/, ['hamza kisai khalaf ibn-dhakwan~']],
  ['17:13', /يُلَقَّا|يَلْقَا/, ['hamza kisai khalaf ibn-dhakwan~']],
  ['20:58', /[سِسُ]وًى/, ['hamza kisai khalaf shuba~', 'warsh~ abu-amr~']],
  ['75:36', /سُدًى/, ['hamza kisai khalaf shuba~', 'warsh~ abu-amr~']],
  ['33:53', /إِنَا/, ['hamza kisai khalaf hisham~']],
  ['17:83', /نَأَى/, ['hamza kisai khalaf shuba']],
  ['17:23', /كِلَا/, ['hamza kisai khalaf', '']],
  [null, /الرِّبَا|رِبًا/, ['hamza kisai khalaf', '']],
  ['23:44', /تَتْرَى/, ['hamza kisai khalaf ibn-dhakwan~']],
  ['23:44', /تَتْرًى/, ['', '']],
  [null, /رُؤْيَايَ/, ['kisai idris~', 'warsh~ abu-amr~']],
  [null, /رُؤْيَاكَ/, ['duri-kisai idris~', 'warsh~ abu-amr~']],
  [null, /لرُّؤْيَا$/, ['kisai khalaf', 'warsh~ abu-amr~']],
  [null, /بَلَىٰ$/, ['hamza kisai khalaf shuba~', 'warsh~ abu-amr~']],
  [null, /مَتَىٰ$/, ['hamza kisai khalaf', 'warsh~ abu-amr~']],
  [null, /عَسَىٰ$|عَسَى$/, ['hamza kisai khalaf', 'warsh~ duri-amr~']],
  [null, /^(?:[وف]َ)?أَنَّىٰ?$|(?:وَيْلَتَىٰ?|حَسْرَتَىٰ?|أَسَفَىٰ?)$/, ['hamza kisai khalaf', 'warsh~ duri-amr~']],
  [null, /دُّنْيَا$/, ['hamza kisai khalaf duri-amr~', 'warsh~ abu-amr~']],
];

function yaWays(word, k, ref, isHead, count) {
  const single = ref === '17:72' ? (count ? ['hamza kisai khalaf shuba'] : ['hamza kisai khalaf shuba abu-amr yaqub']) : oneOf(SINGLE, ref, word.text);
  if (single) return single[0] ? ways(...single) : null;
  const plain = plainText(word.text);
  if (word.s[k].c === 'ر') return ways('hamza kisai khalaf abu-amr ibn-dhakwan~');
  const between = isHead || isFeminine(word, ref) ? 'warsh~ abu-amr~' : 'warsh~';
  return ways(KISAI_ONLY.test(plain) ? 'kisai' : 'hamza kisai khalaf', between);
}

/* ---- An alif before a rāʾ with an i at the end of its word ---- */

const AFTER_RA = /^(?:ه|ها|هم|هما|هن|ك|كم|نا)?$/;
const RA_WAYS = [
  [/جَارِ$/, ways('duri-kisai duri-amr~')],
  [/حِمَارِ/, ways('abu-amr duri-kisai ibn-dhakwan~')],
  [/الْغَارِ$/, ways('abu-amr duri-kisai~ ibn-dhakwan~')],
  [/^هَارٍ$/, ways('abu-amr kisai shuba qalun~ ibn-dhakwan~')],
  [/الْبَوَارِ$|الْقَهَّارِ$/, ways('abu-amr duri-kisai ibn-dhakwan~', 'warsh~ hamza~')],
  [/رَارِ$|رَارٍ$/, ways('abu-amr kisai khalaf hamza~ ibn-dhakwan~', 'warsh~ hamza~', 'rest -khalaf-hamza khallad~')],
];

function raAlif(word) {
  if (/(?:الْجَوَارِ|تُمَارِ)$/.test(word.text)) return -1;
  const { s } = word;
  const k = s.findIndex((sound, i) => i > 1 && sound.c === 'ر' && sound.v === 'i' && !sound.dbl && s[i - 1].c === 'ا' && s[i - 1].long && AFTER_RA.test(plainText(word.text.slice(sound.at[1]))));
  return k < 0 ? -1 : k - 2;
}

/* ---- Single words ---- */

const naming = (pattern, notation, at = null) => ({ pattern, notation, at });
/* The pattern ends at the letter before the alif. */
const WORDS = [
  naming(/ال?تَّوْرَ(?=ا)/, ways('abu-amr kisai khalaf ibn-dhakwan hamza~ warsh~', 'qalun~ warsh~ hamza~', 'rest -warsh -hamza')),
  naming(/ك(?=َافِرِينَ$)/, ways('abu-amr duri-kisai ruways ibn-dhakwan~')),
  naming(/ن(?=ّ?َّ?اسِ$)/, ways('duri-amr~', '')),
  naming(/ع(?=َافًا$)/, ways('khalaf-hamza khallad~', ''), '4:9'),
  naming(/ءَ?(?=اتِيكَ)|(?=آتِيكَ)/, ways('khalaf-hamza khalaf khallad~', ''), '27'),
  naming(/مِحْر(?=َابِ$)/, ways('ibn-dhakwan', '')),
  naming(/مِحْر(?=َابَ$)/, ways('ibn-dhakwan~', '')),
  naming(/عِمْر(?=َانَ$)|الْإِكْر(?=َامِ$)|إِكْر(?=َاهِهِنَّ$)/, ways('ibn-dhakwan~', '')),
  naming(/حَو(?=َارِيِّينَ$)|لشّ(?=َارِبِينَ$)|لشَّ(?=ارِبِينَ$)/, ways('ibn-dhakwan~', '')),
  naming(/مَش(?=َارِبُ$)/, ways('hisham~ ibn-dhakwan~', '')),
  naming(/ع(?=َابِدٌ$|َابِدُونَ$)/, ways('hisham~', ''), '109'),
  naming(/جَبّ?(?=َّ?ارِينَ$)|جَبَّ(?=ارِينَ$)/, ways('duri-kisai')),
  naming(/أَنص(?=َارِي$)/, ways('duri-kisai', '')),
  naming(/طُغْي(?=َانِهِمْ$)|ءَ?اذ(?=َانِهِم|َانِنَا)|آذ(?=َانِهِم|َانِنَا)|ب(?=َارِئِكُمْ$)|(?:س|يُس|نُس)(?=َارِع)|الْجَو(?=َارِ$)|مِشْك(?=َاةٍ$)/, ways('duri-kisai', '')),
  naming(/الْب(?=َارِئُ$)|(?:يُو|أُو)(?=َارِي)|تُم(?=َارِ$)/, ways('duri-kisai~', '')),
  naming(/ن(?=َّ?صَار)|نَص(?=َار)|أُس(?=َار)|كُس(?=َال)|يَت(?=َام)|سُك(?=َار)/, null),
];

/** The first ā of naṣārā, usārā, kusālā, yatāmā and sukārā. */
const firstOfTwo = (word) => (/(?:نَّ?صَارَ?ى|أُسَارَ?ى|كُسَالَ?ى|يَتَامَ?ى|سُكَارَ?ى)/.test(ordered(word.text).replace('نَّ', 'نَّ')) || /^[وال]*(?:نصارى|أسارى|كسالى|يتامى|سكارى)$/.test(plainText(word.text)) ? word.s.findIndex((sound) => sound.c === 'ا' && sound.long) - 1 : -1);

function named(word, ref) {
  const text = word.text;
  for (const { pattern, notation, at } of WORDS) {
    if (!notation || (at && at !== ref && at !== ref.split(':')[0])) continue;
    const match = pattern.exec(text);
    if (!match) continue;
    const end = match.index + match[0].length;
    const k = word.s.findIndex((sound, i) => word.s[i + 1]?.c === 'ا' && word.s[i + 1].long && sound.at[1] >= end);
    if (k >= 0) return { k, notation: ref === '27:43' && /كَافِرِينَ$/.test(text) ? ways('abu-amr duri-kisai yaqub ibn-dhakwan~') : notation };
  }
  return null;
}

/* ---- Verbs of three letters ---- */

const VERBS = [
  [/^[وفأ]*(?:جاء|شاء)(?:ت|وا|ه|ك|كم|هم|ها|نا|ني|ته|تك|تكم|تهم|تها|تنا|وه|وك|وكم|وهم|وها|وني|انا)?$/, 'hamza khalaf ibn-dhakwan hisham~'],
  [/^[وف]*زاد(?:ه|هم|كم|ته|تهم|وكم|وهم|تكم)?$/, 'hamza ibn-dhakwan~ hisham~'],
  [/^[وف]*خاب$/, 'hamza ibn-dhakwan~ hisham~'],
  [/^ران$/, 'hamza kisai khalaf shuba'],
  [/^[وف]*(?:خاف|خافت|خافوا|زاغ|زاغوا|طاب|ضاق|ضاقت|حاق)$/, 'hamza'],
];

function verb(word, ref) {
  const plain = plainText(word.text);
  const found = VERBS.find(([pattern]) => pattern.test(plain));
  if (!found || /خَافُونِ|الزَّاد/.test(word.text)) return null;
  const k = word.s.findIndex((sound) => sound.c === 'ا' && sound.long) - 1;
  if (k < 0 || word.s[k + 2]?.v === 'i' || (/زاد$/.test(plain) && word.s[k + 2].tan)) return null;
  return { k, who: ref === '2:10' && /زاد/.test(plain) ? 'hamza ibn-dhakwan hisham~' : found[1] };
}

/* ---- Raʾā, "saw" ---- */

const SEES = /^[وفأ]*رأ(?:ى|اه|اك|اها)$|^[وف]*رآ(?:ه|ك|ها)$/;

function saw(word, after, ref) {
  if (!SEES.test(plainText(word.text)) || !/رَّ?(?:أَى|آ|أَا)/.test(ordered(word.text).replace('رَّ', 'رَ').replace('رّ', 'ر'))) return null;
  const k = word.s.findIndex((sound) => sound.c === 'ر');
  const both = lean({ ...word, text: lean(word, k + 1, FULL_MARK) }, k, FULL_MARK);
  const held = { between: lean({ ...word, text: lean(word, k + 1, HALF_MARK) }, k, HALF_MARK), hamza: lean(word, k + 1, FULL_MARK), both, ra: lean(word, k, FULL_MARK) };
  if (opensWithWasl(after) && /ى/.test(word.text)) return { notation: [['open', 'rest'], ['ra', 'hamza khalaf shuba']], forms: held, note: 'pause' };
  if (/ى/.test(word.text)) return { notation: [['open', 'rest'], ['between', 'warsh~'], ['hamza', 'abu-amr'], ['both', `hamza kisai khalaf ibn-dhakwan hisham~ shuba${ref === '6:76' ? '' : '~'}`]], forms: held };
  return { notation: [['open', 'rest'], ['between', 'warsh~'], ['hamza', 'abu-amr ibn-dhakwan~'], ['both', 'hamza kisai khalaf shuba~ ibn-dhakwan~ hisham~']], forms: held };
}

/* ---- The letters that open a surah ---- */

const TA_HA = ways('hamza kisai khalaf shuba', '');
const OPENING = [
  [/^الم?ر$/, 'ra', ways('abu-amr ibn-amir hamza kisai khalaf shuba')],
  [/^كهيعص$/, 'ha', ways('abu-amr kisai shuba', 'nafi~', 'rest nafi~')],
  [/^كهيعص$/, 'ya', ways('ibn-dhakwan hamza kisai khalaf shuba hisham~ duri-amr~', 'nafi~', 'rest nafi~')],
  [/^طه$/, 'ta', TA_HA], [/^طه$/, 'ha', ways('abu-amr hamza kisai khalaf shuba warsh~')],
  [/^يس$/, 'ya', ways('kisai khalaf shuba rawh hamza~', 'nafi~ hamza~', 'rest -hamza')],
  [/^طسم?$/, 'ta', TA_HA], [/^حم$/, 'ha', ways('hamza kisai khalaf ibn-dhakwan shuba', 'warsh~ abu-amr~')],
];

export const INCLINED = [
  {
    id: 'from-ya',
    ways: PLAIN_WAYS,
    * find(words, next, { ref }) {
      const surah = Number(ref.split(':')[0]);
      let blind = 0;
      for (const [i, word] of words.entries()) {
        if (saw(word, null, ref)) continue;
        const plain = plainText(word.text);
        const more = KISAI_MORE.test(plain) ? 'kisai' : DURI_MORE.test(plain) ? 'duri-kisai' : null;
        const k = more ? lastAlif(word) : yaAlif(word);
        if (k < 0) continue;
        const isHead = HEADS.has(surah) && (i === words.length - 1 || MORE_HEADS.has(`${ref} ${word.text}`));
        const said = more ? ways(more, /مرضات/.test(plain) ? '' : 'warsh~') : yaWays(word, k, ref, isHead, ref === '17:72' ? blind++ : 0);
        if (!said) continue;
        /* The alif is dropped when going on, before tanwīn and before a letter with no vowel. */
        const onPause = k >= word.s.length - 2 && (word.s.at(-1).tan || opensWithWasl(words[i + 1] ?? (isHead ? null : next)));
        yield { at: word.at, ways: said, forms: forms(word, k), ...(onPause ? { note: 'pause' } : {}) };
      }
    },
  },
  {
    /* The rāʾ alone, when its alif is dropped before a letter with no vowel. */
    id: 'ra-before-still',
    ways: [{ id: 'open', who: 'rest' }, { id: 'inclined', who: 'susi~' }],
    * find(words, next) {
      for (const [i, word] of words.entries()) {
        const k = /ى$/.test(plainText(word.text)) && !word.s.at(-1).tan && opensWithWasl(followed(words, i, next)) ? yaAlif(word) : -1;
        if (k >= 0 && word.s[k].c === 'ر') yield { at: word.at, forms: { inclined: lean(word, k, FULL_MARK) } };
        if (/^تَرَاءَى/.test(word.text)) yield { at: word.at, ways: [['open', 'rest'], ['inclined', 'hamza khalaf']], forms: { inclined: lean(word, 1, FULL_MARK) } };
      }
    },
  },
  {
    id: 'before-ra',
    ways: [{ id: 'open', who: 'rest' }, { id: 'between', who: 'warsh~' }, { id: 'inclined', who: 'abu-amr duri-kisai ibn-dhakwan~' }],
    * find(words) {
      for (const word of words) {
        const k = raAlif(word);
        if (k >= 0) yield { at: word.at, ways: RA_WAYS.find(([pattern]) => pattern.test(ordered(word.text).normalize('NFC')))?.[1], forms: forms(word, k) };
      }
    },
  },
  {
    id: 'verbs',
    ways: [{ id: 'open', who: 'rest' }, { id: 'inclined', who: 'hamza' }],
    * find(words, next, { ref }) {
      for (const word of words) {
        const found = verb(word, ref);
        if (found) yield { at: word.at, ways: [['open', 'rest'], ['inclined', found.who]], forms: { inclined: lean(word, found.k, FULL_MARK) } };
      }
    },
  },
  {
    id: 'raa',
    ways: [{ id: 'open', who: 'rest' }, { id: 'between', who: 'warsh~' }, { id: 'ra', who: '' }, { id: 'hamza', who: 'abu-amr' }, { id: 'both', who: 'hamza kisai khalaf' }],
    * find(words, next, { ref }) {
      for (const [i, word] of words.entries()) {
        const found = saw(word, followed(words, i, next), ref);
        if (found) yield { at: word.at, ways: found.notation, forms: found.forms, ...(found.note ? { note: found.note } : {}) };
      }
    },
  },
  {
    id: 'words-inclined',
    ways: PLAIN_WAYS,
    * find(words, next, { ref }) {
      for (const word of words) {
        const found = named(word, ref);
        if (found) yield { at: word.at, ways: found.notation, forms: forms(word, found.k) };
        const first = firstOfTwo(word);
        if (first >= 0) yield { at: word.at, part: 'first', ways: ways('duri-kisai~', ''), forms: forms(word, first) };
        if (ref === '88:5' && /آنِيَةٍ$/.test(word.text)) yield { at: word.at, ways: ways('hisham~', ''), forms: { inclined: `ءَ۪انِيَةٍ`.replace('َ۪', FULL_MARK) } };
        /* The nūn of naʾā, with the hamza after it. */
        if (/نَأَىٰ$/.test(word.text)) yield { at: word.at, part: 'nun', ways: ways(ref === '17:83' ? 'kisai khalaf khalaf-hamza shuba~' : 'kisai khalaf khalaf-hamza', ''), forms: { inclined: lean({ ...word, text: lean(word, word.s.length - 2, FULL_MARK) }, word.s.length - 3, FULL_MARK) } };
      }
    },
  },
  {
    id: 'opening-letters',
    ways: PLAIN_WAYS,
    * find(words) {
      for (const word of words.slice(0, 1)) {
        for (const [pattern, part, said] of OPENING) if (pattern.test(plainText(word.text))) yield { at: word.at, part, ways: said, note: part };
      }
    },
  },
];

/* ---- The hāʾ of femininity, when stopping ---- */

const ALWAYS = new Set([...'فجثتزينبلذودشمس']);
const NEVER_ALONE = new Set([...'أكهرء']);
/* Written with an open tāʾ, which al-Kisāʾī stops on as a hāʾ. */
const OPEN_TA = /^[وفبل]*(?:رحمت|نعمت|سنت|امرأت|قرت|فطرت|شجرت|جنت|لعنت|ابنت|بقيت|معصيت|كلمت)$/;

/* Singular for some readers and plural for others, written with an open tāʾ. */
const SOME_SINGULAR = new Set(['6:115', '10:33', '10:96', '12:7', '12:10', '12:15', '24:7', '29:50', '34:37', '35:40', '40:6', '41:47', '77:33']);
const SINGULAR_WORD = /^[وفبل]*(?:كلم|آي|غياب|الغرف|بين|ثمر|جمال|لعن)[ةت]$/;
/** Whether a singular word is written with an open tāʾ. */
export const hasOpenTa = (word, ref) => {
  const plain = plainText(word.text);
  return (OPEN_TA.test(plain) && Boolean(word.s.at(-1).v)) || (SOME_SINGULAR.has(ref) && SINGULAR_WORD.test(plain));
};

function beforeHa(word) {
  const { s } = word;
  const k = s.length - 2;
  if (k < 1) return null;
  const letter = s[k].c;
  if (s[k].long) return null;
  if (ALWAYS.has(letter)) return 'kisai hamza~';
  if (NEVER_ALONE.has(letter)) {
    const one = s[k - 1];
    const two = s[k - 2];
    const soft = one && ((one.c === 'ي' && (one.long || isStill(one))) || one.v === 'i' || (isStill(one) && two?.v === 'i'));
    if (soft) return /فِطْرَ/.test(word.text) ? 'kisai~ hamza~' : 'kisai hamza~';
  }
  return 'kisai~ hamza~';
}

export const INCLINED_STOPS = [
  {
    id: 'ha-of-femininity',
    when: 'stop',
    ways: [{ id: 'open', who: 'rest' }, { id: 'inclined', who: 'kisai hamza~' }],
    * find(words, next, { ref }) {
      for (const word of words) {
        const openTa = hasOpenTa(word, ref);
        if (!openTa && !/ة$/.test(plainText(word.text))) continue;
        const said = beforeHa(word);
        if (!said) continue;
        /* Ḥamza stops on a t where the tāʾ is written open, so only al-Kisāʾī is left there. */
        const who = openTa ? said.replace(' hamza~', '') : said;
        const k = word.s.length - 2;
        const text = lean(word, k, FULL_MARK);
        yield { at: word.at, ways: [['open', 'rest'], ['inclined', who]], forms: { inclined: text.replace(/[ةت][\u064b-\u0652]*$/, 'ه') } };
      }
    },
  },
];
