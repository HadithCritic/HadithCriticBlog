/**
 * Put the one-character symbol of an honorific where a translation spells it
 * out: "Rāfiʿ (may God be pleased with him) narrated" becomes "Rāfiʿ ﵁ narrated".
 *
 * Only an honorific set after a name is replaced. A prayer that is part of what
 * is said ("May God have mercy on you") stays in words, and so does the rare
 * honorific that has no symbol. The Arabic beside it settles which one is meant
 * where the English could stand for two.
 */

/** Symbols by who they are said of: him, her, two people, or more. */
const PLEASED = { him: '﵁', her: '﵂', both: '﵄', them: '﵃' };
const PEACE = { him: '﵇', her: '﵍', both: '﵉', them: '﵈' };
const MERCY = { him: '﵀', them: '﵏' };
const PLEASED_WITH_WOMEN = '﵅';
const BLESSED = { usual: 'ﷺ', withFamily: '﵌', withoutPeace: '﵆', prayerAndPeace: '﵊' };

const SYMBOLS = 'ﷺﷻ﷾﷿﵀-﵏';
const GOD = String.raw`(?:God|Allah|Allāh)(?:,? (?:Most High|the Exalted|the Most High|Almighty|Exalted),?)?`;
const WHOM = String.raw`(?:him|her|them both|both of them|the two of them|them all|all of them|them|whom)`;
const FAMILY = String.raw`(?: and (?:upon )?his (?:family|household))`;

const bare = (arabic) => (arabic ?? '').replace(/[\p{M}ـ]/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s+/g, ' ');

function personOf(words) {
  if (/both|two/.test(words)) return 'both';
  if (/them/.test(words)) return 'them';
  return /her/.test(words) ? 'her' : 'him';
}

/** "Them" may stand for two people, or for women, where the Arabic says so. */
function pleased([, whom], arabic) {
  const person = personOf(whom);
  if (person === 'them' && !/عنهم(?!\p{L})/u.test(arabic)) {
    if (/عنهما/.test(arabic)) return PLEASED.both;
    if (/عنهن(?!\p{L})/u.test(arabic)) return PLEASED_WITH_WOMEN;
  }
  return PLEASED[person];
}

/** "God will have mercy on him" (yarḥamuhu) is said of the living, and is no honorific. */
function mercy([, whom], arabic) {
  if (/يرحمه الله/.test(arabic) && !/(?<!\p{L})و?رحمه الله|رحمة الله عليه/u.test(arabic)) return undefined;
  const person = personOf(whom);
  return person === 'them' && /رحمهما/.test(arabic) ? undefined : MERCY[person];
}

const BLESSING_AR = /ﷺ|صلي الله (?:تعالي )?عليه/;

/* Said after another's name ("Gabriel, peace be upon him"), it is only peace,
   though the passage may bless the Prophet elsewhere. */
const THE_PROPHET = /(?:Prophet|Messenger|Apostle|Mu[hḥ]ammad|al-Q[aā]sim)(?: of (?:God|Allah|Allāh))?(?:[’']s)?[”’"']?$/;
const ANOTHER_NAME = /(?:^|[^\p{L}\p{M}])[ʿʾ‘’']?(?:al-)?\p{Lu}[\p{L}\p{M}ʿʾ]*(?:[’']s)?[”’"'\])]*$/u;

function peace([, before, after], arabic, name) {
  const person = personOf(before ?? after);
  if (person !== 'him' || !BLESSING_AR.test(arabic)) return PEACE[person];
  if (THE_PROPHET.test(name)) return BLESSED.usual;
  if (/عليه السلام/.test(arabic)) return PEACE.him;
  /* "Fāṭima (peace be upon him)", a slip of the translation. */
  if (ANOTHER_NAME.test(name)) return /عليها السلام/.test(arabic) ? PEACE.her : PEACE.him;
  return BLESSED.usual;
}

function blessing(match, arabic) {
  if (/\b(?:them both|both of them|upon them|bless them)\b/i.test(match[0])) return undefined;
  if (!/peace|famil|household/i.test(match[0]) && !BLESSING_AR.test(arabic)) return undefined;
  if (/famil|household/i.test(match[0])) return /peace/i.test(match[0]) ? BLESSED.withFamily : BLESSED.withoutPeace;
  return /عليه الصلاة والسلام/.test(arabic) && !BLESSING_AR.test(arabic) ? BLESSED.prayerAndPeace : BLESSED.usual;
}

/** What is said of people, each with the symbol it calls for. */
const OF_PEOPLE = [
  [String.raw`(?:may )?${GOD} be (?:well[- ])?pleased with (${WHOM})`, pleased],
  [String.raw`(?:may )?${GOD} have mercy (?:up)?on (${WHOM})`, mercy],
  [String.raw`(?:may )?(?:${GOD}[’']s )?(?:peace and (?:blessings?|prayers)|(?:blessings?|prayers) and peace)(?: of ${GOD})? be upon ${WHOM}${FAMILY}?`, blessing],
  [String.raw`(?:may )?${GOD} bless (?:him|them(?: both)?)${FAMILY}?(?: and (?:grant|give) (?:him|them) (?:abundant )?peace)`, blessing],
  [String.raw`(?:may )?${GOD} bless him${FAMILY}?`, blessing],
  [String.raw`(?:up)?on him be (?:blessings?|prayers) and peace`, blessing],
  [String.raw`(?:may )?peace (?:be )?upon (${WHOM})|(?:up)?on (${WHOM}) be peace`, peace],
].map(([words, symbol]) => ({ whole: new RegExp(`^(?:${words})$`, 'i'), words, symbol }));
const PEOPLE = OF_PEOPLE.map(({ words }) => words.replace(/\((?!\?)/g, '(?:')).join('|');

/* After a word, or a word with its possessive: in brackets, between dashes, or
   set off by commas. A prayer of its own begins with a capital, except in a
   title that capitalizes every word. */
const AFTER_NAME = String.raw`(?<=[\p{L}\p{M}ʿʾ'’”)\]⦘${SYMBOLS}])`;
/* A passage may begin with it, where the name ends the one before. */
const IN_BRACKETS = new RegExp(String.raw`(?:^|${AFTER_NAME}),?\s*[([]\s*(${PEOPLE})\s*[,.]?\s*[)\]]`, 'giu');
const IN_DASHES = new RegExp(String.raw`${AFTER_NAME}\s*[—–]\s*(${PEOPLE})\s*[—–]\s*`, 'giu');
const AFTER_COMMA = new RegExp(String.raw`${AFTER_NAME}(,?)\s+(?=[a-z]|God|Allah|Allāh)(${PEOPLE})(,{0,2})(?=[\s.;:!?)\]”’'"—…]|$)`, 'gu');

const IN_CAPITALS = new RegExp(String.raw`${AFTER_NAME}(,)\s+(?=May God (?:Be|Have|Bless) |Peace Be )(${PEOPLE})(,?)(?=[\s.;:)”’]|$)`, 'giu');

/* Words a subject runs straight into, so that no comma is left between them. */
const VERB = /^\s+(?:and|or|\p{Ll}{2,}ed|said|says?|was|were|is|are|had|has|have|used|would|will|did|does|may|went|came|comes|sent|took|gave|made|saw|sees|heard|told|wrote|stood|sat|kept|led|spoke|ate|drank|slept|fell|rose|forbade|held|left|sought|brought|bought|sold|fought|read|set|struck|swore|lost|died|put|began|knew|found|commands?|forbids?|met|got|let|hates?|descends?|created|then|also|never|himself|herself|in|on|at|to|with|as|when|while|until|after|before|about)(?![\p{L}\p{M}])/u;
/* What is not a name before a phrase that no comma sets off. */
const SAYING = /(?:^|[^\p{L}\p{M}])(?:say|says|said|saying|and|that|or|of|pray|prayed|asked|invoked?|with|the|then|by|words|may)$/iu;

function symbolFor(phrase, arabic, name) {
  const words = phrase.replace(/\s+/g, ' ').trim();
  for (const { whole, symbol } of OF_PEOPLE) {
    const match = whole.exec(words);
    if (match) return symbol(match, arabic, name);
  }
  return undefined;
}

/** What is said of God, with the Arabic formula each stands for. */
const OF_GOD = [
  { words: String.raw`(?:al)?mighty and (?:majestic|exalted|sublime)|majestic and (?:al)?mighty`, formula: /عز و ?جل|جل و ?عز/, symbol: '﷿' },
  { words: String.raw`blessed and (?:exalted|most high)|exalted and blessed`, formula: /تبارك و ?تعالي/, symbol: '﵎' },
  { words: String.raw`glorified and (?:exalted|most high)`, formula: /سبحانه و ?تعالي/, symbol: '﷾' },
].map((entry) => ({ ...entry, whole: new RegExp(`^(?:${entry.words})$`, 'i') }));
const GODS = OF_GOD.map(({ words }) => words).join('|');
/* God by name, or a word that is His ("God's path", "His saying"). */
const OF_HIM = String.raw`\b(?:God|Lord|Allah|Allāh|He|Him|(?:His|God[’']s) \p{Ll}+|Merciful|Compassionate|Compell?er|Compelling|Lord of (?:Might|the worlds))(?:[’']s)?”?|[﷿﷾﵎]`;
const EPITHET = String.raw`(?:the )?(${GODS})(?: (?:is|be) (?:He|God))?`;
const AFTER_GOD = new RegExp(String.raw`(?<=${OF_HIM})(?:(,?)\s+${EPITHET}(,?)|,?\s*(?:[—–]\s*)?[([]${EPITHET}[)\]](?:\s*[—–])?|\s*[—–]\s*${EPITHET}\s*[—–])(?![\p{L}\p{M}-])`, 'giu');

/** The Arabic decides where it has one formula; otherwise the English is taken at its word. */
function symbolOfGod(phrase, arabic) {
  const present = OF_GOD.filter(({ formula }) => formula.test(arabic));
  const own = ({ whole }) => whole.test(phrase);
  return (present.find(own) ?? (present.length === 1 ? present[0] : OF_GOD.find(own))).symbol;
}

const SYMBOL_IN_BRACKETS = new RegExp(`\\s*\\(\\s*([${SYMBOLS}])\\s*\\)`, 'gu');
/* A passage that had both the symbol and the words now has it twice. */
const SYMBOL_TWICE = new RegExp(`([${SYMBOLS}])(?:\\s+\\1)+`, 'gu');

/** An English passage with its honorifics as symbols. The Arabic is what it translates. */
export function withSymbols(english, arabicText) {
  if (!english) return english;
  const arabic = bare(arabicText);
  const comma = (kept, rest) => (kept && !VERB.test(rest) ? ',' : '');
  const inline = (found, before, phrase, after, at, all) => {
    const name = all.slice(0, at);
    if (!before && (SAYING.test(name) || /^God\s/.test(phrase))) return found;
    const symbol = symbolFor(phrase, arabic, name);
    return symbol ? ` ${symbol}${comma(after, all.slice(at + found.length))}` : found;
  };
  const enclosed = (end) => (found, phrase, at, all) => {
    const symbol = symbolFor(phrase, arabic, all.slice(0, at));
    return symbol ? ` ${symbol}${end}` : found;
  };
  return english
    .replace(IN_BRACKETS, enclosed(''))
    .replace(IN_DASHES, enclosed(' '))
    .replace(IN_CAPITALS, inline)
    /* Twice, for one honorific after another. */
    .replace(AFTER_COMMA, inline)
    .replace(AFTER_COMMA, inline)
    .replace(AFTER_GOD, (found, _before, plain, after, bracketed, dashed, at, all) => {
      const symbol = symbolOfGod(plain ?? bracketed ?? dashed, arabic);
      return ` ${symbol}${comma(after, all.slice(at + found.length))}`;
    })
    .replace(SYMBOL_IN_BRACKETS, ' $1')
    .replace(SYMBOL_TWICE, '$1')
    .replace(/^ /, '');
}
