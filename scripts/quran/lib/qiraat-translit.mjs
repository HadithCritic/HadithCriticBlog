/* Transliterates a fully voweled form in the site's style: māliki, wa-ttakhadhū,
   bi-l-ḥaqqi, ʿalayhum. The article is not assimilated and a hamza that opens
   the word is not written.

   Whether an opening wāw, fāʾ, bāʾ, lām, kāf, sīn or hamza is a particle cannot
   be read off the letters (fa-taḥnā or fataḥnā), so the words among the
   variants where it belongs to the root are listed below. A new source of
   variants needs the list read again. */

const CONSONANTS = {
  ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'ḥ', خ: 'kh', د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 'ṣ', ض: 'ḍ',
  ط: 'ṭ', ظ: 'ẓ', ع: 'ʿ', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ي: 'y', ة: 't',
  ء: 'ʾ', أ: 'ʾ', إ: 'ʾ', ؤ: 'ʾ', ئ: 'ʾ',
};
const SUN = new Set([...'تثدذرزسشصضطظلن']);
const VOWEL = { '\u064e': 'a', '\u064f': 'u', '\u0650': 'i', '\u064b': 'an', '\u064c': 'un', '\u064d': 'in' };
const SHADDA = '\u0651';
const SUKUN = '\u0652';
const DAGGER = '\u0670';

/* Words whose opening alif takes i although their third letter carries ḍamma. */
const OPENS_WITH_I = /^(اس[ْ]?م|اب[ْ]?ن|ام[ْ]?ر|ام[ْ]?ش|اق[ْ]?ض|ائ[ْ]?ت)/;

/* Common words the simple text writes without their long ā. */
const WRITTEN_SHORT = [[/لَكِن/g, 'لَاكِن'], [/^هَذ/, 'هَاذ'], [/رَّحْمَنِ|رَّحْمَنُ|رَّحْمَنَ/g, (word) => word.replace('مَن', 'مَان')]];
const spell = (word) => WRITTEN_SHORT.reduce((text, [short, full]) => text.replace(short, full), word.normalize('NFC'));

/** The word as letters, each with its marks sorted out. */
export function letters(word) {
  const out = [];
  for (const char of spell(word).replace(/آ/g, 'أ\u064e\u0627').replace(/\u0640/g, '')) {
    if (/[\u064b-\u0652\u0670]/.test(char)) {
      const last = out.at(-1);
      if (char === SHADDA) last.double = true;
      else if (char === SUKUN) last.still = true;
      else if (char === DAGGER) last.dagger = true;
      else last.vowel = VOWEL[char];
    } else out.push({ letter: char, vowel: '', double: false, still: false, dagger: false });
  }
  return out;
}

const bare = (l) => l && !l.vowel && !l.double && !l.still;
const closed = (l) => l && (l.double || (l.still && !l.vowel) || (!l.vowel && !l.dagger && !'اى'.includes(l.letter)));

/* Matched against the word transliterated with no particle split off. Each
   pattern says how the word opens when its first letter is a particle. */
const PARTICLES = [
  ['w', /^w[aā](?!dd|lad[au]n$|lāyat|liyy|ḍaʿ|ḥy[au]hu|jh[iī]|rāʾ|ʿadn|ʿīd|ṣiyy|ṭʾ|ḥidat)/],
  ['f', /^f[aā](?!ṣṣala|ṭaran|kih|kk|tanū|t?taḥnā|zaʿi|zzaʿa|rraqū|raqū|rihīna|wāqin|tan$|tīl)/],
  ['b', /^bi(?!qyat|yūt|ʾsin|h[iu]$|ya$)/],
  ['l', /^l(?:i(?!ya$|badan|tnāhum)|a(?!bith|dn|dun|ghw|hab|hbin|h[uā]m?$|hā|kin|mastum|mmā|w|ykata|ʿall|ʿna)|āttakh)/],
  ['k', /^kālj/],
  ['s', /^sa(?=[nty][aui][^y])/],
  ['ʾ', /^a(?:fatum|fatam|rahṭ|shahid|ttakhadhnā|tuḥājj|tumidd|walam|waʾ|yaḥs|yaʾmu?r|ʾ[aāiu]|ṣal|ṣṭafā|man$|lam$)/],
];
const AFTER_PARTICLE = [
  ['b', /^bi(?!kiyy)/],
  ['l', /^l(?:i(?!bās|ya$|yy)|a(?!kin|mmā|n$)|[ty][auū])/],
  ['s', /^sa(?=[nty][aui][^y])/],
  ['w', /^wa/],
  ['f', /^fa/],
];
const LETTER = { ء: 'ʾ', أ: 'ʾ', و: 'w', ف: 'f', ب: 'b', ل: 'l', ك: 'k', س: 's' };

/** How many of the word's opening letters are one-letter particles. */
export function countParticles(word) {
  const ls = letters(word);
  const opening = LETTER[ls[0]?.letter];
  const whole = body(ls.map((l, i) => (i ? l : { ...l, double: false })), true);
  if (!PARTICLES.some(([letter, pattern]) => letter === opening && pattern.test(whole))) return 0;
  const rest = ls.slice(1);
  const second = LETTER[rest[0]?.letter];
  const tail = second && body(rest, false);
  const allowed = opening === 'ʾ' ? 'wf' : 'wf'.includes(opening) ? 'bls' : '';
  return second && allowed.includes(second) && AFTER_PARTICLE.some(([letter, pattern]) => letter === second && pattern.test(tail)) ? 2 : 1;
}

/** One stretch of letters with no particle in front. `opens`: nothing is pronounced before it. */
function body(ls, opens) {
  let out = '';
  let i = 0;
  const isDivineName = ls[0]?.letter === 'ا' && ls[1]?.letter === 'ل' && ls[2]?.letter === 'ل' && ls[2].double && ls[3]?.letter === 'ه';
  if (ls[0]?.letter === 'ا' && bare(ls[0])) {
    const isArticle = ls[1]?.letter === 'ل' && !ls[1].vowel && !ls[1].double && ls.length > 3 && !/^ال[ْ]?ت[َ]?ق/.test(ls.map((l) => l.letter).join(''));
    if (isDivineName) {
      out = opens ? 'Allā' : 'llā';
      i = 3;
    } else if (ls[1]?.letter === 'ل' && ls[2]?.letter === 'ل' && ls[3]?.letter === 'ذ') {
      /* The dual relative, written with two lāms: alladhāni. */
      out = opens ? 'a' : '';
      i = 2;
    } else if (isArticle) {
      out = opens ? 'al-' : 'l-';
      i = 2;
      if (ls[2] && SUN.has(ls[2].letter)) ls[2] = { ...ls[2], double: false };
      /* The article before a waṣl alif: al-ism. */
      if (ls[2]?.letter === 'ا' && closed(ls[3])) { out += 'i'; i = 3; }
      else if ('أإ'.includes(ls[2]?.letter)) ls[2] = { ...ls[2], silentHamza: true };
    } else {
      if (opens) {
        const text = ls.map((l) => l.letter).join('');
        const third = ls[1]?.double ? ls[1] : ls[2];
        out = ls[1]?.letter === 'ل' && ls[1].double ? 'a' : third?.vowel === 'u' && !OPENS_WITH_I.test(text) ? 'u' : 'i';
      }
      i = 1;
    }
  }
  const first = i;
  for (; i < ls.length; i += 1) {
    const l = ls[i];
    const last = i === ls.length - 1;
    if (l.letter === 'ا') {
      const before = out.at(-1);
      /* The alif written after a final wāw or a tanwīn is silent. */
      if (/(an)$/.test(out) && ls[i - 1]?.vowel === 'an') continue;
      if (last && ls[i - 1]?.letter === 'و' && /[ūw]$/.test(out)) continue;
      if (before === 'a') out = `${out.slice(0, -1)}ā`;
      continue;
    }
    if (l.letter === 'ى' && !l.vowel) {
      if (ls[i - 1]?.vowel === 'an') continue;
      out = `${out.replace(/[aā]$/, '')}ā`;
      continue;
    }
    /* A letter of prolongation. */
    if ((l.letter === 'و' || l.letter === 'ي') && !l.vowel && !l.double && !l.dagger) {
      if (l.letter === 'و' && ls[i - 1]?.vowel === 'u') { out = `${out.slice(0, -1)}ū`; continue; }
      if (l.letter === 'ي' && ls[i - 1]?.vowel === 'i') { out = `${out.slice(0, -1)}ī`; continue; }
    }
    const hidden = 'ءأإئ'.includes(l.letter) && !l.still && i === first && (i === 0 || l.silentHamza);
    const sound = hidden ? '' : CONSONANTS[l.letter] ?? (l.letter === 'ى' ? 'y' : null);
    if (sound === null) throw new Error(`No transliteration for ${l.letter} (U+${l.letter.codePointAt(0).toString(16)})`);
    out += l.double ? sound + sound : sound;
    out += l.dagger ? 'ā' : l.vowel;
  }
  return out;
}

/**
 * One voweled word.
 * @param {string} word
 * @param {number} particles how many of its opening letters are one-letter particles
 */
export function transliterate(word, particles = countParticles(word)) {
  const vocative = word.normalize('NFC').match(/^يَا(?=ع|بن|بْن|بُن|ل|ح)/);
  if (vocative) return `yā ${transliterate(word.normalize('NFC').slice(vocative[0].length), 0).replace(/^[iu](?=bn)/, '')}`;
  const ls = letters(word);
  /* After thumma the lām of command loses its vowel: l-yaqḍū. */
  if (ls[0]?.letter === 'ل' && ls[0].still) return `l-${body(ls.slice(1), false)}`;
  /* A doubled first letter only marks assimilation from the word before. */
  if (ls[0]?.double) ls[0] = { ...ls[0], double: false };
  let out = '';
  let rest = ls;
  for (let n = 0; n < particles; n += 1) {
    const [head, ...tail] = rest;
    const sound = 'ءأإ'.includes(head.letter) ? '' : CONSONANTS[head.letter];
    out += `${sound}${head.vowel}-`;
    rest = tail;
  }
  /* li- swallows the alif of the article: للناس, لله. */
  if (particles && rest[0]?.letter === 'ل' && word.replace(/[\u064b-\u0652]/g, '').slice(particles - 1).startsWith('لل')) {
    if (rest[0].double) return `${out}ll${rest[0].dagger ? 'ā' : rest[0].vowel}${body(rest.slice(1), false)}`.replace('llah', 'llāh');
    if (!rest[0].vowel) return `${out}${body([{ letter: 'ا', vowel: '', double: false, still: false, dagger: false }, ...rest], false)}`;
  }
  return out + body(rest, particles === 0);
}
