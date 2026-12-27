/* The text of al-Kashshāf as he argues it and not as it was printed. The master
   holds it a printed page at a time, and most pages end inside a sentence. This
   joins the pages of a passage and divides it again where he does: at each
   question he puts, and at each phrase of the verse he goes on to. The two
   languages are kept side by side by matching their sentences on length, on the
   note numbers they share and on the places where the pages met. No wording is
   changed. */

/* Stands in the joined text where one page met the next, until the paragraphs are made. */
const SEAM = '\ue000';
const wordsIn = (text) => text.split(/\s+/).filter(Boolean).length;
const lettersIn = (text) => (text.match(/\p{L}/gu) ?? []).length;

/* ── Joining the pages ───────────────────────────────────────────── */

const bare = (word) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** The words the English has twice, at the foot of a page and again at the head of the next. */
function repeated(before, after) {
  const [a, b] = [before.split(' '), after.split(' ')];
  /* A word or two on either side of a stop or a quotation mark can be there by right. */
  const least = /[\p{L}\p{N}]$/u.test(before) && /^[\p{L}\p{N}]/u.test(after) ? 1 : 3;
  for (let size = Math.min(6, a.length, b.length); size >= least; size -= 1) {
    const [foot, head] = [a.slice(-size).map(bare), b.slice(0, size).map(bare)];
    if (foot.every(Boolean) && foot.join(' ') === head.join(' ')) return size;
  }
  return 0;
}

/* What the translation adds at the head of a page to pick up the sentence. */
const PICKED_UP = /^\[Continuation of [\d:]+\]\s*(?:…|\.{3})?\s*/;

/** Two pages of English as one text: the dots, dashes and repeated words that only mark the turn of the page go. */
export function joinEnglish(before, after, seam = SEAM) {
  if (!before || !after) return `${before}${after}`;
  let [foot, head] = [before.trimEnd(), after.trimStart().replace(PICKED_UP, '')];
  if (/(?:…|\.{3})$/.test(foot)) head = head.replace(/^\[\D[^\]]*\]\s*/, '');
  const dotted = /\s*(?:…|\.{3})$/.test(foot) || /^[“‘"']?(?:…|\.{3})/.test(head);
  if (dotted) [foot, head] = [foot.replace(/\s*(?:…|\.{3})$/, ''), head.replace(/^([“‘"']?)(?:…|\.{3})\s*/, '$1')];
  if (/[—–-]$/.test(foot) && /^[—–-]/.test(head)) head = head.replace(/^[—–-]+\s*/, '');
  const twice = repeated(foot, head);
  if (twice) head = head.split(' ').slice(twice).join(' ');
  const tight = /[—–]$/.test(foot) || /^[,.;:?!)\]”’]/.test(head);
  return `${foot}${tight ? '' : ' '}${seam}${head}`;
}

export const joinArabic = (before, after, seam = SEAM) => (before && after ? `${before.trimEnd()} ${seam}${after.trimStart()}` : `${before}${after}`);

/* ── Sentences ───────────────────────────────────────────────────── */

const QUESTION_AR = /^ف[إا]ن قلت/;
const QUESTION_EN = /^[Ii]f (?:you (?:ask|say)|it is (?:asked|said))\b/;
/* A stop, with the note numbers and closing marks that follow it. */
const END_AR = /[.؟!](?:[\s»)\]”"]|«[\d-]+»)*(?=[\s\ue000]|$)|(?=ف[إا]ن قلت)/g;
const END_EN = /(?<!\b(?:[A-Za-z]|ibn|vol|vols|no|nos|cf|lit|etc|i\.e|e\.g|viz|pp|ed|d|b|St|Dr|Mr))[.?!](?:[’”"')\]]|\s*\[[\d-]+\])*(?=[\s\ue000]|$)(?=[\s\ue000]*(?:$|[^\p{Ll}\s\ue000]))|(?<=[.?!](?:[’”"')\]]|\s*\[[\d-]+\])*)\n\n|(?=\b[Ii]f (?:you (?:ask|say)|it is (?:asked|said))\b)/gu;

function sentences(text, end) {
  const cuts = [...text.matchAll(end)].map((match) => match.index + match[0].length);
  return [...new Set([0, ...cuts, text.length])].sort((a, b) => a - b)
    .map((at, index, all) => text.slice(at, all[index + 1])).slice(0, -1)
    .reduce((list, piece) => (lettersIn(piece) || !list.length ? [...list, piece] : [...list.slice(0, -1), list.at(-1) + piece]), []);
}

/* Where a very long sentence in the Arabic goes on to another report or reading. */
const TURNS = /(?<=[،؛:.»)]\s*)(?=(?:وقيل|وقرئ|وقرأ|وعن|وروى|وروي|والمعنى|ومعناه|وأما|ويجوز|ويحتمل|ومنه)(?![\u0621-\u064a]))/g;
const UNWIELDY = 260;
const arabicSentences = (text) => sentences(text, END_AR).flatMap((piece) => (lettersIn(piece) > UNWIELDY ? sentences(piece, TURNS) : [piece]));

const seamless = (text) => text.replaceAll(SEAM, '').trimStart();
const tokens = (text, note, question) => [
  ...[...text.matchAll(note)].map((match) => match[1]),
  ...(text.includes(SEAM) ? ['seam'] : []),
  ...(question.test(seamless(text)) ? ['question'] : []),
];
const describe = (list, note, question) => list.map((text) => ({ text, size: lettersIn(text), tokens: tokens(text, note, question), asks: question.test(seamless(text)) }));

/* ── Matching the two languages ──────────────────────────────────── */

const WIDEST = 6;
/* Set by eye on the book: how far lengths stray, and what a shared mark that does not match costs. */
const [STRAY, MISMATCH, UNEVEN] = [9, 7, 1.3];

const unlike = (a, b) => {
  const rest = [...b];
  let missing = 0;
  for (const token of a) {
    const at = rest.indexOf(token);
    if (at < 0) missing += 1; else rest.splice(at, 1);
  }
  return missing + rest.length;
};

/** The cost of the best pairing up to every place, and of the best from it to the end. */
function pairing(ar, en) {
  const ratio = en.reduce((n, s) => n + s.size, 0) / Math.max(1, ar.reduce((n, s) => n + s.size, 0));
  const running = (list) => list.reduce((sums, s) => [...sums, sums.at(-1) + s.size], [0]);
  const [A, E] = [running(ar), running(en)];
  const cost = (i, j, di, dj) => {
    if (!di || !dj) return 9 + (di + dj) * 3 + MISMATCH * [...ar.slice(i, i + di), ...en.slice(j, j + dj)].reduce((n, s) => n + s.tokens.length, 0);
    const expected = ratio * (A[i + di] - A[i]);
    const off = E[j + dj] - E[j] - expected;
    const sizes = (off * off) / (2 * STRAY * Math.max(expected, 25));
    return Math.min(sizes, 40) + UNEVEN * (di + dj - 2) + (di > 1 && dj > 1 ? 2.5 : 0)
      + MISMATCH * unlike(ar.slice(i, i + di).flatMap((s) => s.tokens), en.slice(j, j + dj).flatMap((s) => s.tokens));
  };
  const grid = () => Array.from({ length: ar.length + 1 }, () => new Float64Array(en.length + 1).fill(Infinity));
  const near = (i, j) => Math.abs(A[i] * ratio - E[j]) < 900 + 0.05 * E.at(-1);
  const [to, from] = [grid(), grid()];
  const back = Array.from({ length: ar.length + 1 }, () => []);
  const steps = [];
  to[0][0] = 0;
  for (let i = 0; i <= ar.length; i += 1) for (let j = 0; j <= en.length; j += 1) {
    if (to[i][j] === Infinity) continue;
    for (let di = 0; di <= WIDEST && i + di <= ar.length; di += 1) for (let dj = di ? 0 : 1; dj <= WIDEST && j + dj <= en.length; dj += 1) {
      if ((di > 2 && dj > 2) || !near(i + di, j + dj)) continue;
      const step = cost(i, j, di, dj);
      steps.push([i, j, di, dj, step]);
      if (to[i][j] + step < to[i + di][j + dj]) { to[i + di][j + dj] = to[i][j] + step; back[i + di][j + dj] = [i, j]; }
    }
  }
  from[ar.length][en.length] = 0;
  for (const [i, j, di, dj, step] of steps.reverse()) from[i][j] = Math.min(from[i][j], from[i + di][j + dj] + step);
  return { to, from, back };
}

/** Where a sentence ends in both languages, and how much worse the next best match would be. */
export function meetings(ar, en) {
  if (!ar.length || !en.length) return [];
  const { to, from, back } = pairing(ar, en);
  const best = to[ar.length][en.length];
  if (best === Infinity) return [];
  const found = [];
  for (let at = back[ar.length][en.length]; at && (at[0] || at[1]); at = back[at[0]][at[1]]) {
    const [i, j] = at;
    let next = Infinity;
    for (let y = 0; y <= en.length; y += 1) if (y !== j) next = Math.min(next, to[i][y] + from[i][y]);
    for (let x = 0; x <= ar.length; x += 1) if (x !== i) next = Math.min(next, to[x][j] + from[x][j]);
    found.unshift({ i, j, sure: next - best });
  }
  return found;
}

/* ── Dividing ────────────────────────────────────────────────────── */

const SIGNS = /[\u064b-\u0652\u0670]/;
const versed = (text) => text.replace(/\([\d\s]+\)|[^\u0621-\u0652\u0670\s]/g, ' ').split(/\s+/).filter(Boolean);

/** The words of the verse a text begins with, if it does: the edition gives those their vowels. */
export function phraseAt(text, verse) {
  const said = versed(seamless(text).slice(0, 600));
  if (!said.length || !SIGNS.test(said[0])) return '';
  const runs = verse.flatMap((word, at) => {
    if (word !== said[0]) return [];
    let size = 1;
    while (said[size] !== undefined && said[size] === verse[at + size]) size += 1;
    return [size];
  });
  const size = Math.max(0, ...runs);
  return size > 1 || (size === 1 && lettersIn(said[0]) > 3) ? said.slice(0, size).join(' ') : '';
}

/* An answer stays with its question, what someone said with the one who says it, and an “or” with its “either”. */
const GOES_ON = /^(?:قلت|وإما|ف?قال(?:ت|وا)?|ف?قيل ل)(?![\u0621-\u064a])/;

/* The words “if you ask” can also stand inside a sentence. */
const CLOSED = /[.?!](?:[’”"')\]]|\s*\[[\d-]+\])*$/;

const SURE = 4;
/* Enough where a piece would otherwise run on far too long. */
const LIKELY = 2.7;
/* English words: a phrase shorter than this stays with its neighbor, and more than this in one piece is too much. */
const [SHORT, LONG, FITTING] = [55, 230, 130];

/** Cuts a stretch without a question at the phrases he takes up, and where it stays long at the surest sentence end. */
function cutsWithin(places, sizeTo, start, end) {
  const inside = places.filter((place) => place.j > start.j && place.j < end.j && place.i > start.i && place.i < end.i && place.sure >= LIKELY && place.closed && !place.goesOn && !place.uneven);
  const phrases = inside.filter((place) => place.phrase && place.sure >= SURE).reduce((kept, place) =>
    (sizeTo(place.j) - sizeTo((kept.at(-1) ?? start).j) >= SHORT && sizeTo(end.j) - sizeTo(place.j) >= SHORT ? [...kept, place] : kept), []);
  const split = (from, to) => {
    const size = sizeTo(to.j) - sizeTo(from.j);
    if (size <= LONG) return [];
    const parts = Math.max(2, Math.round(size / FITTING));
    const aim = sizeTo(from.j) + size / parts;
    const fits = inside.filter((place) => place.j > from.j && place.j < to.j && sizeTo(place.j) - sizeTo(from.j) >= SHORT && sizeTo(to.j) - sizeTo(place.j) >= SHORT);
    const sure = fits.filter((place) => place.sure >= SURE);
    const open = sure.length || size < LONG * 2 ? sure : fits;
    if (!open.length) return [];
    const cut = open.reduce((a, b) => (Math.abs(sizeTo(b.j) - aim) < Math.abs(sizeTo(a.j) - aim) ? b : a));
    return [cut, ...split(cut, to)];
  };
  const edges = [start, ...phrases, end];
  return [...phrases, ...edges.slice(1).flatMap((edge, index) => split(edges[index], edge))].sort((a, b) => a.j - b.j);
}

/** The pages of a text as one, in both languages, with the places they met still marked. */
const joined = (pages) => pages.slice(1).reduce((text, page) => ({ ar: joinArabic(text.ar, page.ar), en: joinEnglish(text.en, page.en) }), pages[0]);

const tidy = (text) => text.replaceAll(SEAM, '').split(/\n\s*\n/).map((piece) => piece.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n\n');

/**
 * A passage's pages, in order, as paragraphs in both languages.
 * @param {{ar: string, en: string}[]} pages
 * @param {string} [verse] The Arabic of the verses the passage explains.
 * @returns {([string, string] | [string, string, string])[]} Arabic, English, and the words of the verse a paragraph opens on.
 */
export function paragraphsOf(pages, verse = '') {
  if (!pages.length) return [];
  const whole = joined(pages);
  const ar = describe(arabicSentences(whole.ar), /«(\d+-\d+)»/g, QUESTION_AR);
  const en = describe(sentences(whole.en, END_EN), /\[(\d+-\d+)\]/g, QUESTION_EN);
  const words = versed(verse);
  const sums = en.reduce((list, sentence) => [...list, list.at(-1) + wordsIn(sentence.text)], [0]);
  const places = meetings(ar, en).map((place) => ({ ...place, asks: Boolean(ar[place.i]?.asks && en[place.j]?.asks), uneven: Boolean(ar[place.i]?.asks) !== Boolean(en[place.j]?.asks), phrase: phraseAt(ar[place.i]?.text ?? '', words) !== '', closed: CLOSED.test(seamless(en[place.j - 1]?.text ?? '').trimEnd()), goesOn: GOES_ON.test(seamless(ar[place.i]?.text ?? '')) }));
  const asked = places.filter((place) => place.asks);
  const edges = [{ i: 0, j: 0 }, ...asked, { i: ar.length, j: en.length }];
  const cuts = [...asked, ...edges.slice(1).flatMap((edge, index) => cutsWithin(places, (j) => sums[j], edges[index], edge))].sort((a, b) => a.j - b.j);
  const ends = [{ i: 0, j: 0 }, ...cuts, { i: ar.length, j: en.length }];
  const text = (list, from, to) => tidy(list.slice(from, to).map((sentence) => sentence.text).join(''));
  return ends.slice(1).map((end, index) => [text(ar, ends[index].i, end.i), text(en, ends[index].j, end.j)])
    .filter(([a, e]) => a || e)
    .map(([a, e]) => { const phrase = phraseAt(a, words); return phrase ? [a, e, phrase] : [a, e]; });
}

/** A text divided by hand, at the words each paragraph after the first opens on in both languages. */
export function paragraphsAt(pages, openings) {
  const whole = joined(pages);
  const divide = (text, words) => {
    const starts = [0, ...words.map((opening) => text.indexOf(opening))];
    if (starts.some((at, index) => index > 0 && at <= starts[index - 1])) throw new Error('The openings are not in the text in this order.');
    return starts.map((at, index) => text.slice(at, starts[index + 1]).trim());
  };
  const [arabic, english] = [divide(tidy(whole.ar), openings.map(([ar]) => ar)), divide(tidy(whole.en), openings.map(([, en]) => en))];
  return arabic.map((text, index) => [text, english[index]]);
}
