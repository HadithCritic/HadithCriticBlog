import type { APIRoute } from 'astro';
import { placesBySurah } from '../../../../lib/qiraat-rules-data';

/** How many places each general rule has in each surah, for the menus on the page of rules. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(placesBySurah()), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
