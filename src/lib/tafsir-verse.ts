/* Where the words a commentary quotes stand in the verse it explains, so that a
   page can print the verse whole with those words marked. The commentaries and
   the site's Qur'an text spell the same words differently (an alif written or
   left out, a hamza on its seat or off it, one lām for two), so they are compared
   by the letters both always write. Build time only. */

/** Consecutive words of a verse, from one to another, both included. */
export interface WordRun { from: number; to: number }

/* The dagger alif and the small letters are signs over the line, outside the range of the letters. */
const SIGNS = /[^\u0621-\u064a]|\u0640/g;
const WEAK = /[أإآاىيوءؤئ]/g;
const consonants = (text: string): string => text.replace(SIGNS, '').replace(/لل+/g, 'ل').replace(WEAK, '').replace(/ة/g, 'ت');

export const verseWords = (verse: string): string[] => verse.split(/\s+/).filter(Boolean);

interface Letters { text: string; /** The word each letter is in. */ word: number[]; starts: Set<number>; ends: Set<number> }

function lettersOf(words: string[]): Letters {
  const letters = words.map(consonants);
  const word = letters.flatMap((piece, index) => [...piece].map(() => index));
  const bounds = letters.reduce<number[]>((at, piece) => [...at, at.at(-1)! + piece.length], [0]);
  return { text: letters.join(''), word, starts: new Set(bounds.slice(0, -1)), ends: new Set(bounds.slice(1)) };
}

/** The words of the verse a cited phrase covers; none where the verse does not have it. */
export function phraseIn(words: string[], phrase: string): WordRun | null {
  const verse = lettersOf(words);
  const sought = verseWords(phrase).map(consonants).join('');
  if (sought.length < 2) return null;
  const places: number[] = [];
  for (let at = verse.text.indexOf(sought); at >= 0; at = verse.text.indexOf(sought, at + 1)) places.push(at);
  const whole = places.find((at) => verse.starts.has(at) && verse.ends.has(at + sought.length));
  const close = places.find((at) => verse.starts.has(at) || verse.ends.has(at + sought.length));
  const at = whole ?? close ?? (sought.length > 5 ? places[0] : undefined);
  return at === undefined ? null : { from: verse.word[at], to: verse.word[at + sought.length - 1] };
}

/* A run shorter than this is as likely chance as quotation. */
const RUN_WORDS = 2;
const RUN_LETTERS = 6;

/** The words of the verse a report repeats, where nothing marks the quotation: runs of them in the verse's own order. */
export function repeatedIn(words: string[], text: string): WordRun[] {
  const verse = words.map(consonants);
  const said = verseWords(text).map(consonants).filter(Boolean);
  const runs: (WordRun & { letters: number })[] = [];
  let from = 0;
  while (from < verse.length) {
    let best = { to: from - 1, letters: 0, count: 0 };
    for (let start = 0; verse[from] && start < said.length; start += 1) {
      let at = from;
      let next = start;
      let letters = 0;
      let count = 0;
      let to = from - 1;
      while (at < verse.length) {
        if (!verse[at]) { at += 1; continue; }
        if (next >= said.length || verse[at] !== said[next]) break;
        letters += verse[at].length;
        count += 1;
        to = at;
        at += 1;
        next += 1;
      }
      if (letters > best.letters) best = { to, letters, count };
    }
    if (best.count >= RUN_WORDS && best.letters >= RUN_LETTERS) {
      runs.push({ from, to: best.to, letters: best.letters });
      from = best.to + 1;
    } else from += 1;
  }
  return runs.map((run) => ({ from: run.from, to: run.to }));
}

export interface VersePiece { text: string; /** The phrase it belongs to, by its place in the list given. */ mark?: number }

/** Verses as pieces of text, those a phrase covers apart. Where two phrases overlap, the shorter keeps the words. */
export function markVerses(verses: string[], find: (words: string[]) => (WordRun | null)[]): VersePiece[][] {
  const words = verses.flatMap(verseWords);
  const runs = find(words);
  const length = (id: number): number => runs[id]!.to - runs[id]!.from;
  const owner = (index: number): number | undefined =>
    runs.flatMap((run, id) => (run && index >= run.from && index <= run.to ? [id] : [])).sort((a, b) => length(a) - length(b))[0];
  let index = 0;
  return verses.map((verse) => verseWords(verse).reduce<VersePiece[]>((pieces, word) => {
    const mark = owner(index);
    index += 1;
    const last = pieces.at(-1);
    return last && last.mark === mark
      ? [...pieces.slice(0, -1), { ...last, text: `${last.text} ${word}` }]
      : [...pieces, { text: word, ...(mark !== undefined && { mark }) }];
  }, []));
}
