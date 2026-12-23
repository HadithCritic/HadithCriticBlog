import type { APIRoute, GetStaticPaths } from 'astro';
import { atlasSurahs } from '../../../../../lib/qiraat-data';
import { surahRules } from '../../../../../lib/qiraat-rules-data';

export const getStaticPaths = (() => atlasSurahs.map((surah) => ({ params: { surah: String(surah.n) } }))) satisfies GetStaticPaths;

/**
 * Every place in a surah where a general rule of recitation divides the
 * readers. A surah page fetches it when a reader first opens the rules of a
 * verse, since there are about twenty times as many of these as listed words.
 */
export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(surahRules(Number(params.surah))), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
