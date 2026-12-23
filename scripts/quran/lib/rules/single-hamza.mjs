/* One hamza alone: made a long vowel, a wāw or a yāʾ, softened or dropped. */
import { LONG_LETTER, VOWEL_MARK, isStill, last, plainText, rewrite } from './sounds.mjs';

const SOFT = '\u06ec';

/* Words whose still hamza is the second or third letter of the root. Al-Azraq
   lengthens only a hamza that is the first. */
const LATER_IN_ROOT = /ب[ئأ]س|بئر|ذئب|رأس|كأس|شأن|ضأن|دأب|رأي|رؤيا|رءيا|سؤل|لؤلؤ|رئيا|ضئز|جئ|شئ|يشأ|نشأ|تشأ|قرأ|نبأ|نبئ|أنبئ|ذرأ|هيئ|يهيئ|ملئ|ملأ|بارئ|سبأ|السيئ|تسؤ|ننسأ|ينبأ|تبتئس|بوأ|برأ|بدأ|دارأ|ادارأ|خطأ|تأسوا?$|أرجئ|امتلأ|أنشأ|نشأ|هئت|أسأ|طفأ|رزأ|رأفة|استيأس|منسأ|يتبوأ|أخطأ|طمأننتم/;
const FIRST_IN_ROOT = /تأسوا|تأس$|تأسرون|استأ|تستأنس|مستأنس|يستأ/;
/* Shelter: al-maʾwā, tuʾwī, fa-ʾwū. */
const SHELTER = /مأو|تؤوي|فأووا|تؤويه/;
const AZRAQ_EVEN_SO = /بئس|بئر|الذئب/;
const ASBAHANI_KEEPS = /البأس|بأس|لؤلؤ|رئيا|كأس|رأس|الرأس|جئ|نبئ|نبأت|ينبأ|قرأ|هيئ|تؤوي/;
const ABU_AMR_KEEPS = /^(?:يشأ|وإنيشأ|نشأ|تسؤ|ننسأها|نشأها)|^(?:ويهيئ|ينبأ|أنبئهم|نبئنا|نبئ|ونبئهم|اقرأ|وهيئ|وتؤوي|تؤويه|ورئيا|مؤصدة|تسؤهم|تسؤكم|أرجئه)$|بارئكم/;

function readersOfStill(plain) {
  const who = [];
  if (!/^(?:أنبئهم|ونبئهم)$/.test(plain)) who.push(/^نبئنا$/.test(plain) ? 'abu-jafar~' : 'abu-jafar');
  const first = FIRST_IN_ROOT.test(plain) || !LATER_IN_ROOT.test(plain);
  const azraq = (first && !SHELTER.test(plain)) || AZRAQ_EVEN_SO.test(plain);
  const asbahani = !ASBAHANI_KEEPS.test(plain) || /بئس/.test(plain);
  if (azraq || asbahani) who.push(azraq && asbahani ? 'warsh' : 'warsh~');
  if (!ABU_AMR_KEEPS.test(plain)) who.push('abu-amr~');
  if (/الذئب/.test(plain)) who.push('kisai khalaf');
  if (/لؤلؤ/.test(plain)) who.push('shuba');
  if (/مؤتفك/.test(plain)) who.push('qalun~');
  return who.join(' ');
}

const YES_NO = (id, who, other) => [{ id: 'hamza', who: 'rest' }, { id, who }, ...(other ?? [])];

/** Every hamza of a word: [its place among the sounds, the sound before, the sound after]. */
function* hamzas(word) {
  for (let k = 0; k < word.s.length; k += 1) if (word.s[k].c === 'ء' && !word.s[k].wasl) yield [k, word.s[k], word.s[k - 1], word.s[k + 1]];
}

/* A hamza that opens the word, after li-, bi- or wa-bi-, is left alone. */
const AFTER_A_PARTICLE = /^[وف]?[لب][أإ]/;

/* Moving hamza after an i that Abu Jaʿfar makes a yāʾ, and those al-Aṣbahānī shares. */
const YA_ABU_JAFAR = /^رئاء$|خاسئا|ناشئة|شانئك|استهزئ$|قرئ$|لنبوئنهم|ليبطئن|ملئت|خاطئة|مائة|مائتين|فئة|فئتين|الفئتان|فئتكم/;
const YA_ASBAHANI = /خاسئا|ناشئة|ملئت|^فبأي/;

export const SINGLE_HAMZA = [
  {
    id: 'still', ways: YES_NO('long', 'abu-jafar'),
    * find(words) {
      for (const [i, word] of words.entries()) {
        const plain = plainText(word.text);
        if (/يأجوج|ومأجوج|مؤصدة|^ورئيا$/.test(plain)) continue;
        for (const [k, sound, before] of hamzas(word)) {
          if (!isStill(sound) || !before) continue;
          /* After a waṣl alif the vowel before is the one the word before ends in. */
          const joined = before.wasl ? last(words[i - 1] ?? { s: [] }) : before;
          const vowel = joined?.v || (joined?.long ? { ا: 'a', و: 'u', ي: 'i' }[joined.c] : isStill(joined) ? 'i' : null);
          const who = readersOfStill(plain);
          if (!vowel || !who) continue;
          const long = /رؤيا/.test(plain) ? rewrite(word, k, 'و') : rewrite(word, k, LONG_LETTER[vowel]);
          yield { at: word.at, part: `h${k}`, ways: [['hamza', 'rest'], ['long', who]], forms: { hamza: word.text, long }, ...(/رؤيا/.test(plain) ? { note: 'ruya' } : {}) };
        }
      }
    },
  },
  {
    id: 'waw', ways: YES_NO('waw', 'abu-jafar warsh'),
    * find(words, next, { ref }) {
      for (const word of words) {
        for (const [k, sound, before] of hamzas(word)) {
          if (sound.v !== 'a' || before?.v !== 'u' || /سُؤَال|لُؤْلُؤ|هُزُؤ|هُزُو|كُفُؤ|جُزُؤ|نُّ?بُو/.test(word.text)) continue;
          const who = /فُؤَاد/.test(word.text) ? 'warsh~' : /مُؤَذِّن/.test(word.text) ? 'abu-jafar warsh~' : ref === '3:13' ? 'ibn-jammaz ibn-wardan~ warsh' : 'abu-jafar warsh';
          yield { at: word.at, ways: [['hamza', 'rest'], ['waw', who]], forms: { hamza: word.text, waw: rewrite(word, k, 'وَ') } };
        }
      }
    },
  },
  {
    id: 'ya', ways: YES_NO('ya', 'abu-jafar'),
    * find(words) {
      for (const word of words) {
        const plain = plainText(word.text);
        const allah = /لئلا/.test(plain);
        const ayyi = /^ف?بأي(?:كم)?$/.test(plain);
        const mawti = /موطئا/.test(plain);
        if (!allah && !ayyi && !mawti && !YA_ABU_JAFAR.test(plain)) continue;
        for (const [k, sound, before] of hamzas(word)) {
          if (sound.v !== 'a' || before?.v !== 'i') continue;
          const who = allah || ayyi ? 'warsh~' : mawti ? 'abu-jafar~' : YA_ASBAHANI.test(plain) ? 'abu-jafar warsh~' : 'abu-jafar';
          yield { at: word.at, ways: [['hamza', 'rest'], ['ya', who]], forms: { hamza: word.text, ya: rewrite(word, k, `ي${sound.dbl ? '\u0651' : ''}${sound.tan ? '\u064b' : VOWEL_MARK.a}`) } };
          break;
        }
      }
    },
  },
  {
    id: 'drop', ways: YES_NO('none', 'abu-jafar'),
    * find(words) {
      for (const word of words) {
        const plain = plainText(word.text);
        for (const [k, sound, before, after] of hamzas(word)) {
          const up = sound.v === 'u' && after?.long && ((before?.v === 'i' && !AFTER_A_PARTICLE.test(plain)) || (before?.v === 'a' && /يطئون|يطؤون|يطأون|تطئوها|تطئوهم|تطؤوها|تطؤوهم|تطأوه|يطئ|تطئ/.test(plain)));
          const down = sound.v === 'i' && after?.long && before?.v === 'i' && !AFTER_A_PARTICLE.test(plain) && !/خاسئين/.test(plain);
          const muttaka = /متكأ/.test(plain) && sound.tan && before?.v === 'a';
          if (!up && !down && !muttaka) continue;
          const text = rewrite(word, k, '');
          const [from, to] = before.at;
          const revowel = (vowel) => text.slice(0, from) + text.slice(from, to).replace(/[\u064e-\u0650]/, vowel) + text.slice(to);
          const none = up && before.v === 'i' ? revowel('\u064f') : muttaka ? revowel('\u064b') : up ? text.replace('َو', 'َوْ') : text;
          yield { at: word.at, ways: [['hamza', 'rest'], ['none', /المنشئون/.test(plain) ? 'ibn-jammaz ibn-wardan~' : 'abu-jafar']], forms: { hamza: word.text, none } };
        }
      }
    },
  },
  {
    id: 'ara', ways: [{ id: 'hamza', who: 'rest' }, { id: 'soft', who: 'qalun abu-jafar warsh~' }, { id: 'long', who: 'warsh~' }, { id: 'none', who: 'kisai' }],
    * find(words) {
      for (const word of words) {
        if (!/^أَ(?:فَ)?رَأَيْت/.test(word.text)) continue;
        const swap = (to) => word.text.replace('رَأَيْ', to);
        yield { at: word.at, ways: [['hamza', 'rest -warsh'], ['soft', 'qalun abu-jafar warsh~'], ['long', 'warsh~'], ['none', 'kisai']], forms: { hamza: word.text, soft: swap(`رَا${SOFT}يْ`), long: swap('رَايْ'), none: swap('رَيْ') } };
      }
    },
  },
  {
    id: 'soft', ways: YES_NO('soft', 'abu-jafar'),
    * find(words, next, { ref }) {
      for (const word of words) {
        const plain = plainText(word.text);
        const soften = (index) => rewrite(word, index, `${{ a: 'ا', i: 'ى', u: 'و' }[word.s[index].v]}${SOFT}${VOWEL_MARK[word.s[index].v]}`);
        const found = [...hamzas(word)];
        let hit = null;
        if (/إسرائيل|وكائن|فكائن|^كائن/.test(plain)) hit = [found.at(-1)[0], 'abu-jafar'];
        else if (/^لأعنتكم$/.test(plain)) hit = [found.at(-1)[0], 'bazzi~'];
        else if (/^(?:أفأصفاكم|أفأمن|أفأمنوا|أفأمنتم|أفأنت|أفأنتم)$/.test(plain)) hit = [found[1][0], 'warsh~'];
        else if (/^لأملأن$/.test(plain)) hit = [found[1][0], 'warsh~'];
        else if (/^(?:و?ك|ف?ك|وي?ك)أن/.test(plain) && /^(?:[وف]َ|وَيْ)?كَأَن/.test(word.text)) hit = [found[0][0], 'warsh~'];
        else if (/^(?:و?إذ)?تأذن$/.test(plain) && ['7:167', '14:7'].includes(ref)) hit = [found[0][0], 'warsh~'];
        else if (/^(?:واطمأنوا|اطمأن)$/.test(plain) && ['10:7', '22:11'].includes(ref)) hit = [found.at(-1)[0], 'warsh~'];
        else if (/رأي?ت|رآ/.test(plain) && ['12:4', '27:40', '27:44', '28:31', '63:4'].includes(ref)) hit = [found.at(-1)[0], 'warsh~'];
        if (!hit) continue;
        const [k, who] = hit;
        yield { at: word.at, ways: [['hamza', 'rest'], ['soft', who]], forms: { hamza: word.text, soft: soften(k) } };
      }
    },
  },
  {
    id: 'haantum', ways: [{ id: 'hamza', who: 'rest' }, { id: 'short', who: 'qunbul~' }, { id: 'soft', who: 'qalun' }, { id: 'soft-short', who: 'warsh~' }, { id: 'long', who: 'warsh~' }],
    * find(words) {
      for (const [i, word] of words.entries()) if (word.text === 'هَا' && words[i + 1]?.text.startsWith('أَنتُمْ')) yield { at: [word.at[0], words[i + 1].at[1]], ways: [['hamza', 'bazzi qunbul~ yaqub ibn-amir asim hamza kisai khalaf'], ['short', 'qunbul~'], ['soft', 'qalun abu-amr abu-jafar warsh~'], ['soft-short', 'warsh~'], ['long', 'warsh~']], forms: { hamza: 'هَا أَنتُمْ', short: 'هَأَنتُمْ', soft: `هَاا${SOFT}َنتُمْ`, 'soft-short': `هَا${SOFT}َنتُمْ`, long: 'هَانتُمْ' } };
    },
  },
  {
    id: 'allai', ways: [{ id: 'hamza', who: 'qalun qunbul yaqub' }, { id: 'soft', who: 'abu-jafar warsh abu-amr~ bazzi~' }, { id: 'ya', who: 'abu-amr~ bazzi~' }],
    * find(words) {
      for (const word of words) if (/اللَّاءِ$/.test(word.text)) yield { at: word.at, forms: { hamza: word.text, soft: word.text.replace(/ءِ$/, `ى${SOFT}ِ`), ya: word.text.replace(/ءِ$/, 'يْ') } };
    },
  },
  {
    id: 'merge-ya', ways: YES_NO('merged', 'abu-jafar'),
    * find(words) {
      for (const word of words) {
        const plain = plainText(word.text);
        const who = /^النسيء$/.test(plain) ? 'abu-jafar warsh~' : /^بريء$|^بريئا$|^بريئون$|^هنيئا$|^مريئا$|^كهيئة$/.test(plain) ? 'abu-jafar~' : null;
        if (!who) continue;
        const [k, sound] = [...hamzas(word)].at(-1);
        const merged = rewrite(word, k, '').replace(/ي([ْ]?)/, `ي${sound.tan ? { a: 'ً', u: 'ٌ', i: 'ٍ' }[sound.v] : VOWEL_MARK[sound.v]}\u0651`);
        yield { at: word.at, ways: [['hamza', 'rest'], ['merged', who]], forms: { hamza: word.text, merged } };
      }
    },
  },
  {
    id: 'yayas', ways: YES_NO('turned', 'bazzi~'),
    * find(words) {
      for (const word of words) if (/اسْتَيْأَس|تَيْأَس|يَيْأَس/.test(word.text)) yield { at: word.at, forms: { hamza: word.text, turned: word.text.replace('يْأَ', 'ايَ') } };
    },
  },
  {
    id: 'words', alone: true, ways: [{ id: 'hamza', who: 'rest' }, { id: 'none', who: 'abu-jafar' }],
    * find(words) {
      for (const word of words) {
        const plain = plainText(word.text);
        const say = (who, hamza, none) => ({ at: word.at, ways: [['hamza', who], ['none', 'rest']], forms: { hamza, none } });
        if (/يأجوج|مأجوج/.test(plain)) yield say('asim', word.text, word.text.replace('أْ', 'ا'));
        else if (/^ضيزى$/.test(plain)) yield say('ibn-kathir', 'ضِئْزَىٰ', word.text);
        else if (/^مؤصدة$/.test(plain)) yield say('abu-amr yaqub hamza khalaf hafs', word.text, word.text.replace('ؤْ', 'و'));
        else if (/^ورئيا$/.test(plain)) yield { at: word.at, ways: [['hamza', 'rest'], ['none', 'abu-jafar qalun ibn-dhakwan']], forms: { hamza: word.text, none: 'وَرِيًّا' } };
        else if (/^جزءا?$/.test(plain)) yield { at: word.at, ways: [['hamza', 'rest'], ['none', 'abu-jafar']], forms: { hamza: word.text, none: /ا$/.test(plain) ? 'جُزًّا' : 'جُزٌّ' } };
      }
    },
  },
];
