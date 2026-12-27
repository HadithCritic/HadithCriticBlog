/* Reads one passage of al-Ṭabarī's Arabic (Shamela 7798, al-Turkī's edition)
   into typed segments. The export has no line breaks and no markup, only the
   edition's own signs, so the structure is read from those signs and from his
   fixed phrases:

     {…}            Qur'anic wording            [al-Zumar: 67]  its reference
     (3)            an editor's note            [words] (3)     the words a note is on
     ‌ ‌ (ZWNJ)       a heading or a new paragraph
     … and *        the middle, or the ends, of a line of poetry
     حدثنا …        a report: its chain, then its wording
     قال أبو جعفر   his own voice

   No letter is added, dropped or moved: `lettersOf` over the segments must
   give back the letters of the source, and the builder stops if it does not.

   Segments:  { t: 'h', x }            a heading ("القول في تأويل قوله …")
              { t: 'c', x, j? }        his commentary; j where he is named as speaking
              { t: 'v', x }            a view he reports, which the next group supports
              { t: 'g', h?, r: [{ i, m }] }  reports under it, with their heading
              { t: 'p', l: [[a, b] | [a]] }  poetry, a pair of hemistichs to a line
   Runs:      string | ['q', text] | ['r', label, surah, from, to] |
              ['n', note] | ['s', runs, note] */

const MARKS = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/;
const NOTE_BASE = 0xe100;
const NOTE = '[\\uE100-\\uF8FF]';
const HEAD = '\uE001';
const OPEN = '\uE002';
const CLOSE = '\uE003';
const PAGE = '\uE004';
export const isNote = (char) => char >= '\uE100' && char <= '\uF8FF';

/** The letters and figures of a text, for comparing a passage with its source. */
export const lettersOf = (text) => text.replace(/[^\u0621-\u063a\u0641-\u064a\u0671-\u06d3a-zA-Z0-9]/g, '');

/** The text without vowel marks, and where each of its characters came from. */
export function bare(text) {
  let out = '';
  const at = [];
  for (let i = 0; i < text.length; i++) {
    if (MARKS.test(text[i])) continue;
    out += 'أإآٱ'.includes(text[i]) ? 'ا' : text[i] === 'ى' ? 'ي' : text[i];
    at.push(i);
  }
  at.push(text.length);
  return { b: out, at };
}

/** A word reduced to its consonants, so the edition's spelling meets the muṣḥaf's. */
export const skeleton = (word) =>
  bare(word).b.replace(/[اءؤئ]/g, '').replace(/ة/g, 'ه').replace(/و|ي/g, '').replace(/[^\u0621-\u064a]/g, '');

/* ── The editor's notes ──────────────────────────────────────────── */

/** The notes printed under one page, and what continues the last note of the page before. */
export function readNotes(text) {
  const notes = [];
  let carried = '';
  for (const line of text.split('\n')) {
    const found = /^\s*(\d{1,3})\.\s*(.*)$/.exec(line);
    const body = (found ? found[2] : line).trim();
    if (!body) continue;
    if (body.startsWith('=') && !notes.length) carried += ` ${body.replace(/^=\s*/, '')}`;
    else if (found) notes.push({ n: Number(found[1]), text: body });
    else if (notes.length) notes.at(-1).text += ` ${body}`;
    else carried += ` ${body}`;
  }
  return { notes, carried: carried.trim() };
}

/** Whether a note says where a report is found, which the edition puts at the report's end. */
const SOURCED = /^(?:=\s*)?(?:و?ذكره|و?[اأ]خرجه|و?عزاه|تفسير (?:مجاهد|عبد الرزاق|سفيان|الثوري)|سيرة ابن هشام|ال[اأ]ثر|و?ينظر (?:تفسير|ما تقدم)|تقدم|هو في|(?:ال)?تبيان|تفسير)/;
export const isSourceNote = (text) => SOURCED.test(bare(text).b);

/* ── Signs ───────────────────────────────────────────────────────── */

const CITED = /^\s*[\uE100-\uF8FF]?\s*\[([^\]\d]+?)\s*:\s*(\d+)/;

/**
 * A passage as one text in which every sign is a single character: a note is
 * NOTE_BASE + its index, a heading HEAD, a page turn PAGE. `pages` are its
 * fragments, each { text, notes: [{ n, id }] }.
 */
export function joinPages(pages, { endsVerse, surah, surahByName }) {
  const stats = { unmatched: 0, verseNumbers: 0, stray: 0 };
  let inside = false;
  let out = '';
  pages.forEach((page, index) => {
    if (index) out += PAGE;
    const text = page.text.replace(/(?:\s*\u200c)+\s*/g, HEAD).replace(/\s+/g, ' ');
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '{') inside = true;
      if (char === '}') inside = false;
      const mark = char === '(' && /^\(\s*(\d{1,3})\s*\)/.exec(text.slice(i, i + 9));
      if (!mark) {
        if (char === '•' || char === '·' || char === '\u200c' || (char === '?' && /\s/.test(text[i - 1] ?? ' '))) { stats.stray++; continue; }
        out += char;
        continue;
      }
      i += mark[0].length - 1;
      const n = Number(mark[1]);
      const note = page.notes.find((item) => item.n === n);
      if (inside) {
        const cited = CITED.exec(text.slice(text.indexOf('}', i) + 1 || text.length));
        const before = out.replace(new RegExp(`[${PAGE}${NOTE}]`, 'g'), ' ').trim().split(/[\s{]+/).at(-1) ?? '';
        const home = (cited && surahByName(cited[1])) || surah;
        if (!note || endsVerse(home, n, before) || endsVerse(surah, n, before)) {
          out += `(${n})`;
          stats.verseNumbers++;
          continue;
        }
      }
      if (note) out += String.fromCharCode(NOTE_BASE + note.at);
      else stats.unmatched++;
    }
  });
  /* "[words] (3)": the brackets only show how far the note reaches. */
  const text = out
    .replace(new RegExp(`\\[([^\\[\\]]{1,600})\\]\\s*(${NOTE})`, 'g'), (whole, words, note) =>
      /:\s*\d+\s*$/.test(words) ? whole : `${OPEN}${words}${CLOSE}${note}`);
  return { text, stats };
}

/* ── Runs ────────────────────────────────────────────────────────── */

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arabicNumber = (value) => String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);

const tidy = (text) => text
  .replace(new RegExp(`[${PAGE}${HEAD}]`, 'g'), ' ')
  .replace(/\s+/g, ' ')
  .replace(/\s+(?=[،؛:.؟!])/g, '')
  .replace(/\(\s+/g, '(')
  .replace(/\s+\)/g, ')');

/** The text of a segment as runs: Qur'anic wording, references and notes set apart. */
export function toRuns(text, { surahByName }) {
  const runs = [];
  const push = (part) => {
    if (!part) return;
    if (typeof part === 'string' && typeof runs.at(-1) === 'string') runs.push(runs.pop() + part);
    else runs.push(part);
  };
  const source = tidy(text);
  let i = 0;
  while (i < source.length) {
    const char = source[i];
    if (char === '{') {
      const end = source.indexOf('}', i);
      const inner = source.slice(i + 1, end < 0 ? undefined : end);
      const words = inner.replace(new RegExp(`${NOTE}|[*${OPEN}${CLOSE}]`, 'g'), '').replace(/\s*\((\d+)\)/g, (_, n) => ` \u06dd${arabicNumber(n)}`).replace(/\s+/g, ' ').trim();
      if (words) push(['q', words]);
      for (const note of inner.match(new RegExp(NOTE, 'g')) ?? []) push(['n', note.charCodeAt(0) - NOTE_BASE]);
      i = end < 0 ? source.length : end + 1;
    } else if (char === '}') i++;
    else if (char === OPEN) {
      const end = source.indexOf(CLOSE, i);
      if (end < 0) { i++; continue; }
      const note = source[end + 1];
      push(['s', toRuns(source.slice(i + 1, end), { surahByName }), isNote(note ?? '') ? note.charCodeAt(0) - NOTE_BASE : null]);
      i = end + (isNote(note ?? '') ? 2 : 1);
    } else if (char === CLOSE) i++;
    else if (isNote(char)) {
      if (typeof runs.at(-1) === 'string') runs.push(runs.pop().trimEnd());
      push(['n', char.charCodeAt(0) - NOTE_BASE]);
      i++;
    } else if (char === '[') {
      const cited = /^\[([^\[\]\d:]+?)\s*:\s*(\d+)(?:\s*[-،,]\s*(\d+))?([^\[\]]*)\]/.exec(source.slice(i, i + 80));
      const surah = cited && surahByName(cited[1]);
      if (surah && !/[\u0621-\u064a]/.test(cited[4])) {
        const from = Number(cited[2]);
        const to = Math.max(from, Number(cited[3] ?? from));
        push(['r', `${cited[1].trim()} ${arabicNumber(cited[2])}${cited[3] ? `–${arabicNumber(cited[3])}` : ''}${cited[4] ? arabicNumber(cited[4]) : ''}`, surah, from, to]);
        i += cited[0].length;
      } else { push(char); i++; }
    } else if (char === '*') i++;
    else {
      const end = source.slice(i + 1).search(new RegExp(`[{}\\[*${OPEN}${CLOSE}]|${NOTE}`));
      const stop = end < 0 ? source.length : i + 1 + end;
      push(source.slice(i, stop));
      i = stop;
    }
  }
  /* A straight quotation mark is the file's; print has guillemets. */
  const quoted = (run, index, all) => {
    if (typeof run !== 'string') return run[0] === 's' ? ['s', run[1].map(quoted), run[2]] : run;
    return run.replace(/"/g, (_, at) => {
      const before = at ? run[at - 1] : index ? 'x' : ' ';
      const after = run[at + 1] ?? (index < all.length - 1 ? 'x' : ' ');
      return /[\s(«:]/.test(before) && !/[\s.،؛:]/.test(after) ? '«' : '»';
    });
  };
  return runs.map(quoted).map((run, index, all) => {
    if (typeof run !== 'string') return run;
    return (index === 0 ? run.trimStart() : run).replace(index === all.length - 1 ? /\s+$/ : /$^/, '');
  }).filter((run) => run !== '');
}

/** The letters a list of runs shows, back in the source's own form. */
export function runsLetters(runs) {
  return (runs ?? []).map((run) => {
    if (typeof run === 'string') return lettersOf(run);
    if (run[0] === 'q') return lettersOf(run[1].replace(/[٠-٩]/g, (d) => ARABIC_DIGITS.indexOf(d)));
    if (run[0] === 'r') return lettersOf(run[1].replace(/[٠-٩]/g, (d) => ARABIC_DIGITS.indexOf(d)));
    return run[0] === 's' ? runsLetters(run[1]) : '';
  }).join('');
}

/* ── Poetry ──────────────────────────────────────────────────────── */

/* The weight of a hemistich: its letters, a doubled letter and tanwīn counted
   as two. The two halves of a line weigh much the same. */
const weigh = (text) => (text.match(/[\u0621-\u064a\u064b-\u064d\u0651\u0670]/g) ?? []).length;
/* What he says after a line he has quoted. */
const AFTER_LINE = /^(?:يعني|ويعني|يريد|ويريد|يقول|بمعني|اي\s|وقال|فقال|قال\s|وقول|وكقول|وكما|كما|ومنه|ومن\s|وانشد|وهو\s|وهي\s|ويروي|وروي|وينشد|ويقال|يقال|وكذلك|فكذلك|وذلك|وانما|فانما|وقد\s|فجعل|فجعله|فحذف|فادخل|فاخرج|فنصب|فرفع|فخفض|فجزم|فجمع|فوحد|فذكر|فانث|فاضاف|فاراد|فزعم|فمعني|ومعني|واما|فاما|ولم\s+يقل|ونحو|وقوله|فقوله|فان\s+قال|لان|ولان|والعرب|والصواب|واصل|ثم\s+قال|يصف|في\s+(?:اشباه|نظائر|معني)|بالرفع|بالنصب|بالخفض|وفيه|وفي\s+ذلك|حدثنا|حدثني|وبنحو|وبه|واختلف|واولي|فهذا|وهذا|وهذه|وتقول|تقول|ويحتمل|يخاطب|فلم\s+يقل|ففي)/;
const RATIO = { low: 0.62, high: 1.5 };

function wordEnds(text, from, limit) {
  const ends = [];
  const pattern = new RegExp(`[\\s${PAGE}${HEAD}]+|$`, 'g');
  pattern.lastIndex = from;
  for (let found; (found = pattern.exec(text)) && found.index <= limit;) {
    if (found.index > from) ends.push({ end: found.index, next: found.index + found[0].length, turn: found[0].includes(PAGE) || found[0].includes(HEAD) });
    if (!found[0]) break;
  }
  return ends;
}

const rhymeOf = (text) => bare(text.replace(new RegExp(`${NOTE}|[^\\u0621-\\u064a\\u064b-\\u0652]`, 'g'), '')).b.replace(/[اوي]$/, '').at(-1) ?? '';

/** Where the second half of a line ends when his own words follow it. */
function lineEnd(text, start, weight, rhyme) {
  const stop = text.slice(start).search(new RegExp(`[.:{…*${HEAD}]`));
  const limit = stop < 0 ? text.length : start + stop;
  let best = null;
  for (const { end, next, turn } of wordEnds(text, start, limit)) {
    const piece = text.slice(start, end);
    const ratio = weigh(piece) / weight;
    if (ratio > RATIO.high) break;
    if (ratio < RATIO.low) continue;
    const after = bare(text.slice(next, next + 40)).b.replace(new RegExp(`^(?:${NOTE}|\\s)+`), '');
    if (isNote(text[next])) continue;
    const says = AFTER_LINE.test(after) || next >= text.length;
    const score = Math.abs(ratio - 1) * 2 - (says ? 1 : 0) - (turn ? 0.5 : 0) - (rhyme && rhymeOf(piece) === rhyme ? 0.4 : 0) - (/[\u064b-\u064d]?[اىيوه]$/.test(piece.replace(MARKS, '')) ? 0.05 : 0);
    if (!best || score < best.score) best = { end, next, score, says };
  }
  return best ?? { end: limit, next: limit, score: 9, says: false };
}

/** Where a line's second half stops and the next line's first half begins, when nothing stands between. */
function lineTurn(text, from, to, weight, rhyme) {
  let best = null;
  for (const { end, next, turn } of wordEnds(text, from, to)) {
    if (next >= to || isNote(text[next])) continue;
    const [one, two] = [weigh(text.slice(from, end)), weigh(text.slice(next, to))];
    const score = Math.abs(one / weight - 1) + Math.abs(two / weight - 1) - (rhyme && rhymeOf(text.slice(from, end)) === rhyme ? 0.35 : 0) - (turn ? 0.2 : 0);
    if (!best || score < best.score) best = { end, next, score };
  }
  return best;
}

/** Whether a stretch stands inside round brackets, as the edition sets a reading of the Qur'an, its ayahs parted by stars. */
const inBrackets = (text, from, to) =>
  /\([^()]{0,160}$/.test(text.slice(0, from)) && /^[^()]{0,160}\)\s*\[/.test(text.slice(to));

/** Every stretch of poetry in a passage: { from, to, lines: [[a, b] | [a]], sure }. */
export function findPoems(text) {
  const poems = [];
  const middles = [...text.matchAll(/…/g)].map((match) => match.index).filter((at) => {
    const depth = text.lastIndexOf('{', at) > text.lastIndexOf('}', at);
    return !depth;
  });
  for (let k = 0; k < middles.length;) {
    const at = middles[k];
    /* The first half begins after the colon that introduces it. */
    const floor = poems.length ? poems.at(-1).to : 0;
    const head = text.slice(floor, at);
    const cut = Math.max(head.search(new RegExp(`[:.${HEAD}][^:.${HEAD}]*$`)), head.lastIndexOf(PAGE) >= 0 && weigh(head.slice(head.lastIndexOf(PAGE))) > 14 && !/[:]/.test(head.slice(head.lastIndexOf(PAGE))) ? head.lastIndexOf(PAGE) : -1);
    let from = floor + cut + 1;
    while (/\s/.test(text[from]) || text[from] === PAGE) from++;
    const first = text.slice(from, at);
    const weight = weigh(first);
    if (weight < 10 || weight > 48 || /[{}]/.test(first)) { k++; continue; }
    const lines = [];
    let rhyme = '';
    let start = from;
    let sure = true;
    let end = at;
    for (;;) {
      const middle = middles[k];
      const a = text.slice(start, middle);
      const following = middles[k + 1];
      const between = following === undefined ? '' : text.slice(middle + 1, following);
      const joined = following !== undefined && !/[:.{}؟]/.test(between) && weigh(between) < weight * 2.9 && weigh(between) > weight * 1.25;
      if (joined) {
        const turn = lineTurn(text, middle + 1, following, weight, rhyme);
        if (turn) {
          const b = text.slice(middle + 1, turn.end);
          lines.push([a, b]);
          rhyme ||= rhymeOf(b);
          start = turn.next;
          k++;
          continue;
        }
      }
      const tail = lineEnd(text, middle + 1, Math.max(weigh(a), 10), rhyme);
      end = tail.end;
      lines.push([a, text.slice(middle + 1, end)]);
      sure = tail.says || text.slice(end, end + 3).search(/[.:؟]/) >= 0;
      k++;
      break;
    }
    poems.push({ from, to: end, lines, sure });
  }
  /* Single hemistichs, printed between stars. */
  for (const match of text.matchAll(/\*([^*{}…]{12,110})\*(?:\s*\*([^*{}…]{12,110})\*)*/g)) {
    const [from, to] = [match.index, match.index + match[0].length];
    if (poems.some((poem) => from < poem.to && to > poem.from) || inBrackets(text, from, to)) continue;
    const lines = [...match[0].matchAll(/\*([^*]{12,110})\*/g)].map((line) => [line[1]]);
    poems.push({ from, to, lines, sure: true });
  }
  return poems.sort((one, two) => one.from - two.from);
}

/* ── Reports and commentary ──────────────────────────────────────── */

const TELLS = 'حدثنا|حدثنى|حدثني|حدثت|حدثناه|حدثنيه|حدثونا|اخبرنا|اخبرني|اخبرت|انبانا';
const STARTS = new RegExp(`^(?:[وف]?(?:قد\\s+)?)(?:${TELLS})(?=[\\s:،]|$)`);
const LINKS = '(?:حدثنا|حدثني|حدثه|حدثهم|حدثاه|اخبرنا|اخبرني|اخبره|اخبرهم|انبانا|انباني|انبا|ثنا|ثني|نا|انا|اخبرناه|حدثناه|حدثت|اخبرت|عن|سمعت|سمع|سمعنا)';
const HEADING = /^(?:\[?\(?ذكر\s|القول\s+(?:\(\*\)\s+)?في\s|تفسير\s+(?:ال)?سور|سورة\s)/;
/* His own voice after a report, or a turn in his argument. */
const VOICE = /^(?:قال\s+ابو\s+جعفر|(?:و|ف)?قال\s+(?:اخرون|اخر\s|بعضهم|بعض\s|جماعة|غيره|غيرهم)|(?:و|ف|ثم\s+)?اختلف|و?قوله\s*:|(?:ف|و)تاويل|(?:و|ف)?الصواب|(?:و|ف)?اولي\s|(?:و|ف)اما\s|(?:و|ف)ان\s+قال\s|يقول\s+(?:تعالي|جل|عز|الله|تبارك)|(?:و)?يعني\s+(?:تعالي|جل|بذلك|بقوله|عز)|(?:ف|و)معني|وبنحو|وبمثل|وبالذي|ذكر\s+من|(?:و|ف)الذي\s+(?:هو|قلنا|قاله)|وانما\s|(?:و|ف)هذ(?:ا|ه)\s+(?:القول|التاويل|الخبر|الاخبار|الاية|قول)|(?:و|ف)?القول\s|والقراءة|(?:و|ف)?القراة|(?:و|ف)قراته?\s|وقد\s+(?:بينا|دللنا|ذكرنا|تقدم|كان\s+بعض)|غير\s+ان|وكان\s+(?:بعض|ابن\s+زيد|الحسن|مجاهد|قتادة)|والعرب|وكذلك\s+القول|فكذلك|(?:و|ف)كان\s+(?:بعض|معني|تاويل)|(?:و|ف)اذ(?:ا)?\s+كان|(?:و|ف)لا\s+(?:قول|معني|وجه|شك)|وعلي\s+هذا|فعلي\s+هذا|ثم\s+(?:قال\s+(?:تعالي|جل)|اختلف|ابتدا)|و(?:من|في)\s+(?:ذلك|قوله)|واشبه|وزعم|وقيل|وقد\s+قيل|ولو\s+كان|والخبر|فهذ(?:ا|ه|ان))/;
/* A view he reports, which the reports after it support. */
const VIEW = /^(?:(?:و|ف|ثم\s+)?قال\s+(?:اخرون|اخر\s|بعضهم|بعض\s|جماعة|غيره|غيرهم|اكثر|قوم|عامة)|وبنحو|وبمثل|وبالذي)/;
/* Where a long paragraph of his may be divided. */
const TURN = /^(?:قال\s+ابو\s+جعفر|(?:و|ف)?قال\s+(?:اخرون|بعضهم|بعض\s)|(?:و|ثم\s+)?اختلف|وقوله\s*:|فتاويل|وتاويل|(?:و|ف)?الصواب|واولي\s|واما\s|فاما\s|(?:و|ف)ان\s+قال\s|يعني\s+(?:تعالي|جل)|وبنحو|ومن\s+ذلك|وانما\s|وكان\s+بعض|وقد\s+(?:زعم|كان|بينا))/;
const JAFAR = /^قال\s+ابو\s+جعفر/;
const LONG = 760;

/** Places where a sentence begins: after a full stop, a heading sign, or a source note. */
function sentenceStarts(text, sources) {
  const starts = new Map([[0, 'hard']]);
  const pattern = new RegExp(`${HEAD}+\\s*|(${NOTE})?["»]?\\s*[.؟!]["»]?\\s*(${NOTE})?[\\s${PAGE}]*|(${NOTE})[\\s${PAGE}]+`, 'g');
  let depth = 0;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    for (let i = last; i < match.index; i++) if (text[i] === '{') depth = 1; else if (text[i] === '}') depth = 0;
    last = match.index;
    if (depth) continue;
    const note = match[1] ?? match[2] ?? match[3];
    const sourced = note !== undefined && sources.has(note.charCodeAt(0) - NOTE_BASE);
    const kind = match[0].includes(HEAD) ? 'hard' : sourced ? 'sourced' : /[.؟!]/.test(match[0]) ? 'stop' : null;
    if (kind) starts.set(match.index + match[0].length, kind);
  }
  return starts;
}

/** Length of the chain at the head of a report. */
export function chainEnd(text) {
  const { b, at } = bare(text.replace(new RegExp(`[${PAGE}${HEAD}${OPEN}${CLOSE}]`, 'g'), ' '));
  /* "قال: حدثنا X", "عن X", "سمعت X يقول": a link, then a name up to the next stop. */
  const link = new RegExp(`(?:^|[\\s،:])(?:[وف]?قال(?:ا|وا|ت)?\\s*:?\\s*)?[وف]?${LINKS}\\s+`, 'g');
  let end = 0;
  for (let match; (match = link.exec(b));) {
    /* A chain word after more than a name is part of what was said. */
    const gap = b.slice(end, match.index);
    if (end && (/[{"«.؟]/.test(gap) || gap.replace(new RegExp(NOTE, 'g'), '').trim().split(/\s+/).length > 14 || /(?:في\s+قوله|قوله\s*:|\sان(?:ه|ها|هم)?\s|يقول\s*:|\sلما\s)/.test(gap))) break;
    end = match.index + match[0].length;
  }
  if (!end) return 0;
  const rest = b.slice(end);
  /* The last name, up to where its words begin. */
  const stop = rest.search(new RegExp(`[{"«]|\\s*:|[،\\s]+(?:[وف]?(?:قال|قالت|قالا|قالوا|يقول|انه|انها|انهم|ان|اما|لما|سئل|كان|كانوا|كانت|قرا|تلا|انما|يعني)(?=[\\s:،]))|\\s+(?:في\\s+(?:قوله|قول|هذه|الذي|رجل)|قوله|بنحوه|بمثله|مثله|نحوه|مثل\\s|نحو\\s|بمثل\\s|بنحو\\s|بذلك|يرفعه)|[.؟]`));
  if (stop < 0) return at[Math.min(b.length, end)] ?? text.length;
  let cut = end + stop;
  /* "قال:" belongs to the chain when a teacher's name comes before it. */
  const says = /^[،\s]*[وف]?(?:قال|قالت|قالا|قالوا|يقول)(?:\s*[\uE100-\uF8FF])?\s*:/.exec(b.slice(cut)) ?? /^\s*(?:[\uE100-\uF8FF]\s*)?:/.exec(b.slice(cut));
  if (says) cut += says[0].length;
  /* "قال: قال ابن زيد في قوله": the one who speaks is still the chain's. */
  const speaker = /^\s*قال\s+((?:ابن|ابو|عبد|النبي|رسول)?\s*[\u0621-\u064a]+(?:\s+(?:بن|ابن|الله)\s+[\u0621-\u064a]+)*(?:\s+صلي\s+الله\s+عليه\s+وسلم)?)\s*(?=:|في\s+قول)/.exec(b.slice(cut));
  if (speaker) {
    cut += speaker[0].length;
    const colon = /^\s*:/.exec(b.slice(cut));
    if (colon) cut += colon[0].length;
  }
  /* The comma or stop between the two stays with the chain. */
  const pause = /^(?:\s*[\uE100-\uF8FF])*[\s،:.]+(?=[^.\s])/.exec(b.slice(cut));
  if (pause) cut += pause[0].length;
  return at[Math.min(cut, b.length)];
}

const headOf = (text, at, size = 60) => bare(text.slice(at, at + size * 2).replace(new RegExp(`${NOTE}|[${PAGE}${HEAD}${OPEN}${CLOSE}]`, 'g'), ' ')).b.replace(/^[\s\["«(]+/, '').replace(/\s+/g, ' ');

/** Where a report begins inside a sentence of his: "كما حدثنا", "وذلك ما حدثني". */
const LED_IN = new RegExp(`(?:^|[\\s،؛:.])(?:كما|كالذي|وهو\\s+ما|وذلك\\s+ما|وذلك\\s+ان|هو\\s+ما|بما|ما|لما|كالخبر\\s+الذي)\\s+(?:قد\\s+)?(?=(?:${TELLS})[\\s:،])`, 'g');

/** A passage as pieces { k: 'heading' | 'report' | 'say', from, to }, in order and without gaps. */
function divide(text, poems, sources) {
  const starts = sentenceStarts(text, sources);
  const led = new Set();
  const { b, at } = bare(text);
  for (const match of b.matchAll(LED_IN)) led.add(at[match.index + match[0].length]);
  /* A report also follows a colon: "الآثار: حدثنا". */
  for (const match of b.matchAll(new RegExp(`[:؛]\\s+(?=[وف]?(?:${TELLS})[\\s:،])`, 'g'))) {
    if (!/قال(?:ا|وا|ت)?\s*[\uE100-\uF8FF]?\s*$/.test(b.slice(Math.max(0, match.index - 8), match.index))) led.add(at[match.index + match[0].length]);
  }
  const inPoem = (position) => poems.some((poem) => position > poem.from && position < poem.to);
  const places = [...new Set([...starts.keys(), ...led])].filter((position) => position < text.length && !inPoem(position)).sort((one, two) => one - two);
  const pieces = [];
  let current = { k: 'say', from: 0 };
  const open = (k, from) => {
    if (from > current.from) pieces.push({ ...current, to: from });
    current = { k, from };
  };
  let chainTo = 0;
  for (const place of places) {
    if (current.k === 'report' && place < chainTo) continue;
    const kind = starts.get(place);
    const head = headOf(text, place);
    const begins = STARTS.test(head);
    if (kind === 'hard' && HEADING.test(head)) {
      open('heading', place);
      /* A heading runs up to the first report, or to the end of its sentence. */
      const { b: rest, at: map } = bare(text.slice(place));
      const report = rest.search(new RegExp(`[\\s:](?:[وف]?)(?:${TELLS})[\\s:،]`));
      const next = [...starts].filter(([position]) => position > place).map(([position]) => position - place).sort((one, two) => one - two)[0] ?? text.length;
      const to = Math.min(report < 0 ? Infinity : map[report + 1], next, text.length - place) + place;
      open(report >= 0 && map[report + 1] + place === to ? 'report' : 'say', to);
      if (current.k === 'report') chainTo = to + chainEnd(text.slice(to, to + 1500));
      continue;
    }
    if (begins) {
      if (current.k === 'report' && kind === undefined && !led.has(place)) continue;
      if (current.k === 'report' && led.has(place) && kind === undefined) continue;
      open('report', place);
      chainTo = place + chainEnd(text.slice(place, place + 1500));
    } else if (current.k === 'report' && (kind === 'hard' || kind === 'sourced' || (kind === 'stop' && VOICE.test(head)))) {
      open('say', place);
    }
  }
  pieces.push({ ...current, to: text.length });
  return pieces.filter((piece) => text.slice(piece.from, piece.to).trim());
}

/** His own words cut into paragraphs, at his turns of phrase and where one grows long. */
function paragraphsOf(text, from, to, sources) {
  const starts = [...sentenceStarts(text, sources)].filter(([position]) => position > from && position < to).sort(([one], [two]) => one - two);
  const cuts = [from];
  for (const [position, kind] of starts) {
    const size = position - cuts.at(-1);
    const head = headOf(text, position);
    /* What someone is made to ask or answer is not cut from its question. */
    const asked = /[؟!]["»\s]*$/.test(text.slice(cuts.at(-1), position));
    if (kind === 'hard' || (TURN.test(head) && size > 40) || (size > LONG && !asked && /^[وف](?!قال|قيل|قلت|سئل)/.test(head))) cuts.push(position);
  }
  return cuts.map((start, index) => [start, cuts[index + 1] ?? to]);
}

/** One passage as segments. `heading` is its opening formula as the source gives it. */
export function readPassage(joined, { notes, heading = '', surahByName }) {
  const sources = new Set(notes.map((note, index) => (isSourceNote(note) ? index : -1)).filter((index) => index >= 0));
  const poems = findPoems(joined);
  const runs = (from, to) => toRuns(joined.slice(from, to), { surahByName });
  const segments = [];
  const stats = { reports: 0, unsplit: 0, long: 0, poems: poems.length, lines: 0, unsure: 0 };
  const say = (from, to) => {
    let at = from;
    const prose = (start, end) => {
      for (const [one, two] of paragraphsOf(joined, start, end, sources)) {
        const x = runs(one, two);
        if (!x.length) continue;
        const head = headOf(joined, one);
        const alone = x.every((run) => typeof run === 'string' && !lettersOf(run));
        /* A full stop left over from a heading or a poem belongs to what is before it. */
        if (alone) continue;
        segments.push({ t: 'c', x: typeof x[0] === 'string' ? [x[0].replace(/^[\s.،:؛]+/, ''), ...x.slice(1)].filter((run) => run !== '') : x, ...(JAFAR.test(head) ? { j: 1 } : {}), ...(VIEW.test(head) ? { view: 1 } : {}) });
      }
    };
    for (const poem of poems.filter((item) => item.from >= from && item.from < to)) {
      if (poem.from > at) prose(at, poem.from);
      segments.push({ t: 'p', l: poem.lines.map((line) => line.map((half) => toRuns(half, { surahByName }))) });
      stats.lines += poem.lines.length;
      if (!poem.sure) stats.unsure++;
      at = Math.max(at, poem.to);
    }
    if (at < to) prose(at, to);
  };

  const opening = heading && openingLength(joined, heading);
  if (opening) segments.push({ t: 'h', x: runs(0, opening) });
  const body = opening || 0;
  for (const piece of divide(joined, poems, sources)) {
    const from = Math.max(piece.from, body);
    if (from >= piece.to) continue;
    if (piece.k === 'heading') {
      const x = runs(from, piece.to);
      if (x.length) segments.push({ t: from ? 'gh' : 'h', x });
      continue;
    }
    if (piece.k === 'say') { say(from, piece.to); continue; }
    const text = joined.slice(from, piece.to);
    const cut = chainEnd(text);
    const i = toRuns(text.slice(0, cut), { surahByName });
    const inside = poems.filter((poem) => poem.from >= from + cut && poem.to <= piece.to);
    const m = [];
    let at = cut;
    for (const poem of inside) {
      m.push(...toRuns(text.slice(at, poem.from - from), { surahByName }));
      m.push(['p', poem.lines.map((line) => line.map((half) => toRuns(half, { surahByName })))]);
      stats.lines += poem.lines.length;
      if (!poem.sure) stats.unsure++;
      at = poem.to - from;
    }
    m.push(...toRuns(text.slice(at), { surahByName }));
    stats.reports++;
    if (!i.length || !m.length) stats.unsplit++;
    if (text.length > 4000) stats.long++;
    segments.push({ t: 'r', i, m });
  }
  return { segments: group(segments), stats };
}

const plainLetters = (runs) => runs.map((run) => (run[0] === 'p' && Array.isArray(run) ? 'p' : runsLetters([run]))).join('');

/** A chain whose words were cut off by a paragraph sign or a poem gets them back. */
function whole(pieces) {
  const out = [];
  for (const piece of pieces) {
    const last = out.at(-1);
    if (last?.t === 'r' && !plainLetters(last.m) && last.i.at(-1)?.trimEnd?.().endsWith(':') && (piece.t === 'c' || piece.t === 'p')) {
      out[out.length - 1] = { ...last, m: piece.t === 'c' ? piece.x : [['p', piece.l]] };
    } else out.push(piece);
  }
  /* What is left of a report that only repeats its chain is a full stop. */
  return out.map((piece) => (piece.t === 'r' && !plainLetters(piece.m) ? { ...piece, i: [...piece.i, ...piece.m.filter((run) => typeof run !== 'string')], m: [] } : piece));
}

/** Reports that follow one another are one group, under their heading and after the view they support. */
function group(pieces) {
  const segments = whole(pieces);
  const out = [];
  let heading = null;
  for (const segment of segments) {
    if (segment.t === 'gh') {
      if (heading) out.push({ t: 'h', x: heading, s: 1 });
      heading = segment.x;
      continue;
    }
    if (segment.t === 'r') {
      const last = out.at(-1);
      if (!heading && last?.t === 'g') last.r.push({ i: segment.i, m: segment.m });
      else {
        if (last?.view) last.t = 'v';
        out.push({ t: 'g', ...(heading ? { h: heading } : {}), r: [{ i: segment.i, m: segment.m }] });
      }
      heading = null;
      continue;
    }
    if (heading) { out.push({ t: 'h', x: heading, s: 1 }); heading = null; }
    out.push(segment);
  }
  if (heading) out.push({ t: 'h', x: heading, s: 1 });
  return out.map(({ view, ...segment }) => segment);
}

/** How much of the passage its heading takes, with the stop after it; 0 where it does not open with it. */
export function openingLength(joined, heading) {
  const wanted = lettersOf(heading);
  if (!wanted) return 0;
  let seen = '';
  for (let i = 0; i < joined.length; i++) {
    seen += lettersOf(joined[i]);
    if (!wanted.startsWith(seen)) return 0;
    if (seen.length === wanted.length) {
      const rest = /^[\u064b-\u0652]*(?:\s*\))?[\s"]*\}?(?:\s*[\uE100-\uF8FF])?(?:\s*\[[^\[\]]*\])?(?:\s*[\uE100-\uF8FF])?\s*[.:]?/.exec(joined.slice(i + 1));
      const open = joined.slice(0, i + 1).lastIndexOf('{') > joined.slice(0, i + 1).lastIndexOf('}');
      const end = i + 1 + rest[0].length;
      return open && !rest[0].includes('}') ? 0 : end;
    }
  }
  return 0;
}

/** The letters of a passage's segments, in order. */
export function segmentLetters(segments) {
  const lines = (list) => list.map((line) => line.map(runsLetters).join('')).join('');
  const matn = (runs) => runs.map((run) => (run[0] === 'p' && Array.isArray(run) ? lines(run[1]) : runsLetters([run]))).join('');
  return segments.map((segment) => {
    if (segment.t === 'p') return lines(segment.l);
    if (segment.t === 'g') return runsLetters(segment.h) + segment.r.map((report) => runsLetters(report.i) + matn(report.m)).join('');
    return runsLetters(segment.x);
  }).join('');
}

/** The source's letters as `segmentLetters` should give them back: without note numbers and lost signs. */
export const joinedLetters = (joined) => lettersOf(joined);
