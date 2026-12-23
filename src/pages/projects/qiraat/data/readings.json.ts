import type { APIRoute } from 'astro';
import { openSurahs, variantsOf } from '../../../../lib/qiraat-data';
import type { IndexedRasm, IndexedWord } from '../../../../lib/qiraat-inspect';
import type { WordRasm } from '../../../../lib/qiraat-rasm';

const indexedRasm = ({ kind, spelling, note }: WordRasm): IndexedRasm => (note ? [kind, spelling, note] : [kind, spelling]);

/**
 * Every word of the Atlas without its sources, for the search on the Atlas
 * front page. It is fetched once, when that section comes near the screen, so
 * the page itself stays small. The surah pages carry their own readings.
 * It sits a level below them so that one slash redirect can cover all of them.
 */
export const GET: APIRoute = () => {
  const words: IndexedWord[] = openSurahs.flatMap(({ n }) =>
    variantsOf(n).verses.flatMap((verse) =>
      verse.words.map((word, i): IndexedWord => [
        n, verse.v, i + 1, word.printed, word.note ? 1 : 0,
        word.readings.map((reading) => [reading.form, reading.latin, reading.who, reading.tier, ...(reading.outside ?? [])]),
        word.english.en, word.english.sound ? 1 : word.english.note ?? 0,
        word.rasm ? indexedRasm(word.rasm) : 0, word.english.same ?? 0,
      ])));
  return new Response(JSON.stringify(words), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
