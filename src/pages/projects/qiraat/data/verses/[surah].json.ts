import type { APIRoute, GetStaticPaths } from 'astro';
import quranVerses from '../../../../../data/quran/quran-verses.json';
import { openSurahs, variantsOf } from '../../../../../lib/qiraat-data';
import type { SurahTexts } from '../../../../../lib/qiraat-inspect';

export const getStaticPaths = (() => openSurahs.map((surah) => ({ params: { surah: String(surah.n) } }))) satisfies GetStaticPaths;

const english = quranVerses as Record<string, { en: string } | undefined>;

/**
 * The verses of a surah in which a word differs, in Arabic and in English. The
 * search on the Atlas front page fetches the surahs its results are in, a page
 * of them at a time, since all of the verses together would triple its data.
 */
export const GET: APIRoute = ({ params }) => {
  const n = Number(params.surah);
  const texts: SurahTexts = Object.fromEntries(variantsOf(n).verses.map((verse) => [
    verse.v,
    [verse.text, english[`${n}:${verse.v}`]?.en ?? '', verse.words.map((word) => word.at)],
  ]));
  return new Response(JSON.stringify(texts), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
