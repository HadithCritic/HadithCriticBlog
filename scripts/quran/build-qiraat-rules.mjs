/* Builds the places of the general rules of recitation for the Qira'at Atlas:

     node scripts/quran/build-qiraat-rules.mjs <catalog folder>

   <catalog folder>  has "Catalog Data/tanzil-simple-1.1.txt", as for
                     build-qiraat-data.mjs. Run that one first: a rule is read
                     against the words each transmitter has in the Atlas.

   Writes src/data/quran/qiraat-rules/<surah>.json, every place in the surah,
   and src/data/quran/qiraat-rules.json, what each rule comes to over the whole
   Qur'an. The rules are in lib/rules/, their names and explanations in
   src/data/quran/qiraat-rule-texts.ts.

   A surah's file has
     sets    [rule, note or 0, [[way, who], …]], each division of the readers once
     verses  { v, text?, places }, with the text of verses the Atlas does not list
     places  [set, first word, last word, forms?, heard?]
   `who` is twenty marks as in the Atlas. `forms` has the word for each way, or 0
   where it is as printed. `heard` is the word for the readers the place belongs
   to, where that is not the printed one. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { placesOf, textsOf } from './lib/rules/apply.mjs';
import { RULES } from './lib/rules/index.mjs';
import { readSimpleText } from './lib/simple-text.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DATA = join(ROOT, 'src/data/quran');
const [catalogDir] = process.argv.slice(2);
if (!catalogDir) throw new Error('Usage: node scripts/quran/build-qiraat-rules.mjs <catalog folder>');

/** Places named one by one in the summary, for a division found this often or less. */
const FEW = 24;

const simpleText = readSimpleText(catalogDir);

function readVerses(surah) {
  const file = join(DATA, 'qiraat', `${surah}.json`);
  const listed = new Map(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).verses.map((verse) => [verse.v, verse]) : []);
  const verses = [];
  for (let v = 1; simpleText.has(`${surah}:${v}`); v += 1) {
    const ref = `${surah}:${v}`;
    const tokens = simpleText.get(ref).split(' ');
    const variants = listed.get(v)?.words ?? [];
    verses.push({ ref, surah, v, tokens, listed: listed.has(v), texts: textsOf(ref, tokens, variants) });
  }
  return verses;
}

/** One place as it is stored. */
function pack({ at, ways, heard }, set, tokens) {
  const printed = tokens.slice(at[0] - 1, at[1]).join(' ');
  const own = heard && heard !== printed ? heard : 0;
  const forms = ways.map(({ form }) => (form && form !== (own || printed) ? form : 0));
  const place = [set, at[0], at[1], forms.some(Boolean) ? forms : 0, own];
  while (place.at(-1) === 0) place.pop();
  return place;
}

/* --- the summary ---------------------------------------------------------- */

/** Whether two divisions are the same, but for transmitters who have another word in one of them. */
function agree(one, other) {
  const marks = (ways, slot) => Object.fromEntries(ways.map(({ id, who }) => [id, who[slot]]).filter(([, mark]) => mark !== '.'));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  return one.note === other.note && Array.from({ length: 20 }, (_, slot) => slot).every((slot) => {
    const [a, b] = [marks(one.ways, slot), marks(other.ways, slot)];
    return !Object.keys(b).length || same(a, b);
  });
}

function summarize(rule, places) {
  const byDivision = new Map();
  for (const place of places) {
    const ways = place.ways.map(({ id, who }) => ({ id, who }));
    const key = JSON.stringify([ways, place.note]);
    if (!byDivision.has(key)) byDivision.set(key, { ways, note: place.note, refs: [] });
    byDivision.get(key).refs.push(place.ref);
  }
  const kept = [];
  for (const division of [...byDivision.values()].sort((a, b) => b.refs.length - a.refs.length)) {
    const like = kept.find((other) => agree(other, division));
    if (like) like.refs.push(...division.refs);
    else kept.push(division);
  }
  const order = (ref) => ref.split(':').reduce((sum, n) => sum * 1000 + Number(n), 0);
  return {
    id: rule.id,
    ...(rule.when ? { when: rule.when } : {}),
    places: places.length,
    verses: new Set(places.map((place) => place.ref)).size,
    divisions: kept.sort((a, b) => b.refs.length - a.refs.length).map(({ ways, note, refs }) => ({
      ...(note ? { note } : {}),
      ways: ways.map(({ id, who }) => [id, who]),
      places: refs.length,
      ...(refs.length <= FEW ? { refs: [...new Set(refs)].sort((a, b) => order(a) - order(b)) } : {}),
    })),
  };
}

/* --- the build ------------------------------------------------------------ */

mkdirSync(join(DATA, 'qiraat-rules'), { recursive: true });
const all = new Map(RULES.map((rule) => [rule.id, []]));
for (let surah = 1; surah <= 114; surah += 1) {
  const verses = readVerses(surah);
  const sets = new Map();
  const setOf = (id, { ways, note }) => {
    const key = JSON.stringify([id, note ?? 0, ways.map((way) => [way.id, way.who])]);
    if (!sets.has(key)) sets.set(key, sets.size);
    return sets.get(key);
  };
  const built = verses.map((verse, i) => {
    const places = RULES.flatMap((rule) => placesOf(rule, verse, verses[i + 1] ?? null).map((place) => {
      all.get(rule.id).push({ ...place, ref: verse.ref });
      return pack(place, setOf(rule.id, place), verse.tokens);
    }));
    return { v: verse.v, ...(verse.listed ? {} : { text: verse.tokens.join(' ') }), places };
  });
  writeFileSync(join(DATA, 'qiraat-rules', `${surah}.json`), `{"surah":${surah},"sets":[\n${[...sets.keys()].join(',\n')}],"verses":[\n${built.map((verse) => JSON.stringify(verse)).join(',\n')}]}\n`);
}

const summary = RULES.map((rule) => summarize(rule, all.get(rule.id)));
const empty = summary.filter((rule) => !rule.places).map((rule) => rule.id);
if (empty.length) throw new Error(`Qira'at rules: no place was found for ${empty.join(', ')}.`);
writeFileSync(join(DATA, 'qiraat-rules.json'), `[\n${summary.map((rule) => JSON.stringify(rule)).join(',\n')}\n]\n`);
console.log(`Qira'at rules: ${RULES.length} rules, ${summary.reduce((sum, rule) => sum + rule.places, 0)} places.`);
