/* A surah of a commentary divided by the verses its author cites, in the order
   he cites them. Nothing is moved: a section is a run of neighboring reports
   on the same verse, a verse he returns to later opens a new section, and a
   report that cites none stays where he put it. */
import { chainEnd, chainLength, escapeHtml, splitRef, type BookReport, type BookSurah } from './tafsir-book.ts';

export interface Lemma {
  ar: string;
  en: string;
}

/** The reports that follow each other on one cited phrase. */
export interface PhraseGroup {
  /** The phrase as the first of them quotes it; missing where they quote none. */
  lemma?: Lemma;
  reports: BookReport[];
}

export interface VerseSection {
  id: string;
  /** "Verse 14", "Verses 16–17", or the name of what comes before the first cited verse. */
  title: string;
  /** The same in short, for a list: "14", "16–17". */
  short: string;
  groups: PhraseGroup[];
}

const MARKS = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g;
const PAGE_MARK = /\s*⦗[^⦘]*⦘\s*/g;
const letters = (text: string): string => text.replace(MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/[^\u0621-\u064a]/g, '');
const tidy = (text: string): string => text.replace(PAGE_MARK, ' ').replace(/\s+/g, ' ').trim();

const QUOTED = /\{([^{}]*)\}(?:\s*⦗[^⦘]*⦘)?\s*(?:\[[^\]\d]*(\d+)\])?/g;

interface Quotation { text: string; verse: number | null; }
const quotations = (text: string): Quotation[] =>
  [...text.matchAll(QUOTED)].map(([, words, verse]) => ({ text: tidy(words), verse: verse ? Number(verse) : null }));

/** The first phrase a report quotes from the verses it explains, in both languages. */
export function lemmaOf(report: BookReport): Lemma | undefined {
  if (!report.verses.length) return undefined;
  const verses = report.verses.map((ref) => splitRef(ref).verse);
  const ar = quotations(report.ar);
  const en = quotations(report.en);
  const at = Math.max(0, ar.findIndex(({ verse }) => verse !== null && verses.includes(verse)));
  return ar[at] && en[at] ? { ar: ar[at].text, en: en[at].text } : undefined;
}

/** Whether two phrases are one, or one is part of the other. */
function samePhrase(a: Lemma, b: Lemma): boolean {
  const [one, two] = [letters(a.ar), letters(b.ar)];
  return one.includes(two) || two.includes(one);
}

/** "14", "16–17", "3, 5–6". */
export function verseSpan(verses: number[]): string {
  const sorted = [...new Set(verses)].sort((a, b) => a - b);
  const runs = sorted.reduce<number[][]>((found, verse) => {
    const last = found.at(-1);
    return last && verse === last[1] + 1 ? [...found.slice(0, -1), [last[0], verse]] : [...found, [verse, verse]];
  }, []);
  return runs.map(([from, to]) => (from === to ? `${from}` : `${from}–${to}`)).join(', ');
}

const grouped = (groups: PhraseGroup[], report: BookReport): PhraseGroup[] => {
  const lemma = lemmaOf(report);
  const last = groups.at(-1);
  if (last && (!lemma || (last.lemma && samePhrase(last.lemma, lemma)))) {
    return [...groups.slice(0, -1), { ...last, reports: [...last.reports, report] }];
  }
  return [...groups, { ...(lemma && { lemma }), reports: [report] }];
};

export function sectionsOf(surah: BookSurah): VerseSection[] {
  interface Run { verses: string; reports: BookReport[]; }
  const runs = surah.reports.reduce<Run[]>((found, report) => {
    const last = found.at(-1);
    const verses = report.verses.join();
    return last && (!verses || verses === last.verses)
      ? [...found.slice(0, -1), { ...last, reports: [...last.reports, report] }]
      : [...found, { verses, reports: [report] }];
  }, []);
  const cites = runs.some((run) => run.verses);
  return runs.map(({ verses, reports }, index) => {
    const span = verseSpan(reports[0].verses.map((ref) => splitRef(ref).verse));
    const opening = cites ? 'Opening' : 'Reports';
    return {
      id: `s${index + 1}`,
      title: verses ? `${/\D/.test(span) ? 'Verses' : 'Verse'} ${span}` : opening,
      short: verses ? span : opening,
      groups: reports.reduce<PhraseGroup[]>(grouped, []),
    };
  });
}

/* ── A report for this layout ────────────────────────────────────── */

const V = '[\u064b-\u0652\u0670]*';
const spelled = (word: string): string => [...word].map((letter) => letter + V).join('');
const anyOf = (words: string): string => words.split(' ').map(spelled).join('|');
const LINK = new RegExp(`(?:^|\\s)(?:${anyOf('عن نا ثنا أنا أنبأ أنبأنا حدثنا وحدثنا وثنا حدثني أخبرنا أخبرني سمعت سمعنا')})\\s`, 'g');
/* What follows the last teacher: "he said", "on His words", "to the same effect". */
const WORDS_BEGIN = new RegExp(
  `[\\s،,:.]*(?:[{"«]|\\s[وف]?(?:${anyOf('قال قالت قالوا قلت سئل يقول قوله يعني مثله أنه أنهم أن أما لما تلا هذه')})(?=[\\s:،]|$)|\\s${spelled('في')}\\s+${spelled('قول')})`,
);

const MUJAHID = new RegExp(`^${spelled('مجاهد')}`);
const NAME_WORDS = 2;
function saysMore(between: string): boolean {
  const at = between.search(WORDS_BEGIN);
  if (at < 0) return false;
  const said = between.slice(at).replace(/^[\s،,:.]*\S+/, '');
  return (said.match(/[\u0621-\u064a][^\s]*/g) ?? []).length > NAME_WORDS;
}

/** Length of the chain at the start of an Arabic report; 0 where none is set apart. */
export function arabicChainLength(report: BookReport): number {
  if (!chainLength(report)) return 0;
  const words = report.ar.search(/[{"«]/);
  const head = words < 0 ? report.ar : report.ar.slice(0, words);
  const links = [...head.matchAll(LINK)];
  if (!links.length) return 0;
  const after = (index: number): number => links[index].index + links[index][0].length;
  /* A link word inside what was said ("he forbade it from …") is no teacher:
     the chain is over once more than a name stands between two of them. */
  const last = links.findIndex((_, index) => index === links.length - 1 || saysMore(head.slice(after(index), links[index + 1].index)));
  const from = after(last);
  /* Where the English chain ends with Mujāhid, his name ends the Arabic one:
     many of his reports go straight on to the words they explain. */
  const his = MUJAHID.exec(report.ar.slice(from));
  if (his && /Mujahid$/.test(report.en.slice(0, chainLength(report)))) return from + his[0].length;
  const end = report.ar.slice(from).search(WORDS_BEGIN);
  return end < 0 ? 0 : from + end;
}

/** Whether a report of someone else reached the book through its author. */
export const throughAuthor = (report: BookReport, author: string): boolean =>
  Boolean(report.by) && !report.by!.includes(author) && new RegExp(`from ${author}\\b`).test(report.en.slice(0, chainLength(report)));

/* The page turns are the edition's and not the text's, so the words run on
   over them. The verse after a quotation is given by its number alone, as in
   print, with the surah where it is another one. */
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arabicNumber = (text: string): string => text.replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);
const flowing = (text: string): string => text.replace(PAGE_MARK, ' ').replace(/\s+/g, ' ').replace(/\s+(?=[،,.;:؛؟?!])/g, '');
/* The quotation marks in the Arabic are the digital file's and not the print's.
   A straight one, or one without its partner, only looks like a mistake. */
/* These signs sit on the letter before them, which English does not have. */
const BLESSINGS: Record<string, string> = { '\u0611': '(peace be upon him)', '\u0612': '(God have mercy on him)', '\u0613': '(God be pleased with him)' };
const strayQuotes = (ar: string): RegExp => ((ar.match(/«/g) ?? []).length === (ar.match(/»/g) ?? []).length ? /"/g : /["«»]/g);
const small = (text: string): string => `<span class="tb-marker">${text}</span>`;
const ownVerse = (report: BookReport, verse: number): boolean => report.verses.some((ref) => splitRef(ref).verse === verse);

/** The copyist's words, with what he quotes from the Qur'an marked. */
export const colophonHtml = ({ ar, en }: { ar: string; en: string }): { en: string; ar: string } => ({
  en: escapeHtml(en).replace(/\{([^{}]*)\}/g, '<q>\uFD3E$1\uFD3F</q>'),
  ar: escapeHtml(ar).replace(/\{([^{}]*)\}/g, '<q>\uFD3F$1\uFD3E</q>'),
});

/** Both languages of a report as running text, the chain and the Qur'an's words marked. */
export function runningHtml(report: BookReport): { en: string; ar: string } {
  const part = (text: string, from: number, open: string, close: string, drop?: RegExp): string => {
    const [chain, words] = [text.slice(0, from), text.slice(from)].map((piece) => flowing(escapeHtml(drop ? piece.replace(drop, '') : piece)));
    const quoted = words.replace(/\{([^{}]*)\}/g, `<q>${open}$1${close}</q>`);
    return (chain ? `<span class="tb-chain">${chain}</span>` : '') + quoted;
  };
  return {
    /* The ornate parentheses do not mirror, so each language opens with its own. */
    en: part(report.en, chainEnd(report.en, chainLength(report)), '\uFD3E', '\uFD3F').replace(/[\u0611-\u0613]/g, (sign) => BLESSINGS[sign]).replace(/\s*\[([^\[\]\d]+?) (\d+(?:-\d+)?)\]/g, (_, name: string, verse: string) =>
      ` ${small(ownVerse(report, Number.parseInt(verse, 10)) ? verse : `${name} ${verse}`)}`),
    ar: part(report.ar, chainEnd(report.ar, arabicChainLength(report)), '\uFD3F', '\uFD3E', strayQuotes(report.ar)).replace(/\s*\[(?:سورة: )?([^\[\]\d:،]+?)(?:، آية رقم)?: (\d+(?:-\d+)?)\]/g, (_, name: string, verse: string) =>
      ` ${small(ownVerse(report, Number.parseInt(verse, 10)) ? arabicNumber(verse) : `${name} ${arabicNumber(verse)}`)}`),
  };
}
