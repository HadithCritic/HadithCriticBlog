/* The Qur'an's ayahs for the tafsir readers' search: by surah, the Arabic
   without vowel marks and the English. Fetched the first time someone
   searches for words. */
import type { APIRoute } from 'astro';
import suraNames from '../../../data/quran/quran-sura-names.json';
import { ayahText } from '../../../lib/tafsir-text';

const MARKS = /[\u0610-\u061a\u0640\u064b-\u065f\u06d6-\u06ed]/g;

export const GET: APIRoute = () => {
  const ayahs = suraNames.map(({ n, verses: count }) =>
    Array.from({ length: count }, (_, i) => ayahText(n, i + 1)).map(({ ar, en }) => [ar.replace(MARKS, ''), en]));
  return new Response(JSON.stringify(ayahs), { headers: { 'content-type': 'application/json; charset=utf-8' } });
};
