/* The general rules as the pages use them, at build time: each rule with its
   text and what it comes to over the whole Qur'an, and the places of a surah. */
import summary from '../data/quran/qiraat-rules.json';
import { RULE_CHAPTERS, type RuleChapter, type RuleText } from '../data/quran/qiraat-rule-texts';
import { openSurahs, variantsOf } from './qiraat-data';
import { groupPlaces, type RuleNames, type RuleSurah, type SurahRules } from './qiraat-rules';

export interface RuleDivision {
  note?: string;
  ways: Array<[way: string, who: string]>;
  places: number;
  /** Its verses, where they are few. */
  refs?: string[];
}

export interface Rule extends RuleText {
  when?: 'stop';
  places: number;
  verses: number;
  /** How the readers divide, the most common first. */
  divisions: RuleDivision[];
}

type RuleTotals = Pick<Rule, 'id' | 'when' | 'places' | 'verses' | 'divisions'>;

const totals = new Map((summary as unknown as RuleTotals[]).map((rule) => [rule.id, rule]));

export const ruleChapters: Array<Omit<RuleChapter, 'rules'> & { rules: Rule[] }> = RULE_CHAPTERS.map((chapter) => ({
  ...chapter,
  rules: chapter.rules.map((rule) => {
    const total = totals.get(rule.id);
    if (!total) throw new Error(`Qira'at rules: ${rule.id} has no places in src/data/quran/qiraat-rules.json.`);
    return { ...rule, ...total };
  }),
}));

const rules = ruleChapters.flatMap((chapter) => chapter.rules.map((rule) => ({ ...rule, chapter: chapter.id })));
const order = rules.map((rule) => rule.id);

export const ruleTotals = { rules: rules.length, places: rules.reduce((sum, rule) => sum + rule.places, 0) };

const files = import.meta.glob<RuleSurah>('../data/quran/qiraat-rules/*.json', { eager: true, import: 'default' });
const surahs = new Map(Object.values(files).map((file) => [file.surah, file]));

function fileOf(n: number): RuleSurah {
  const file = surahs.get(n);
  if (!file) throw new Error(`Qira'at rules: src/data/quran/qiraat-rules/${n}.json is missing.`);
  return file;
}

export interface VerseOfRules {
  v: number;
  text: string;
  /** How many places the general rules have in it. */
  places: number;
}

/** Every verse of a surah with its text and the number of its places. */
export function versesOf(n: number): VerseOfRules[] {
  const listed = new Map(openSurahs.some((surah) => surah.n === n) ? variantsOf(n).verses.map((verse) => [verse.v, verse.text]) : []);
  return fileOf(n).verses.map(({ v, text, places }) => {
    const words = text ?? listed.get(v);
    if (!words) throw new Error(`Qira'at rules: ${n}:${v} has no text.`);
    return { v, text: words, places: places.length };
  });
}

/** The rules a surah has a place for. */
export const rulesIn = (n: number): Set<string> => new Set(fileOf(n).sets.map(([rule]) => rule));

/** How many places each rule has in each of the 114 surahs. */
export function placesBySurah(): Record<string, number[]> {
  const counts = new Map(rules.map((rule) => [rule.id, new Array<number>(114).fill(0)]));
  for (const { surah, sets, verses } of surahs.values()) {
    for (const [set] of verses.flatMap((verse) => verse.places)) {
      const row = counts.get(sets[set][0]);
      if (row) row[surah - 1] += 1;
    }
  }
  return Object.fromEntries(counts);
}

/** A surah's rules for the page script, each verse's places gathered under their rules. */
export function surahRules(n: number): SurahRules {
  const { sets, verses } = fileOf(n);
  const texts = new Map(versesOf(n).map((verse) => [verse.v, verse.text]));
  const used = new Set(sets.map(([rule]) => rule));
  const names: RuleNames = Object.fromEntries(rules.filter((rule) => used.has(rule.id)).map(({ id, name, chapter, when, ways, notes }) => [id, { name, chapter, when, ways, notes }]));
  return { rules: names, sets, verses: Object.fromEntries(verses.map((verse) => [verse.v, groupPlaces(verse.places, sets, texts.get(verse.v) ?? '', order)])) };
}
