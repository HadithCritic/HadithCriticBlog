import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { blogArtwork } from '../data/blog/blog-artwork';
import { CATEGORIES } from '../lib/categories';

/**
 * The title-level article catalog SearchDialog searches while the full-text
 * /search-index.json is still loading. The dialog also draws its latest
 * studies, its category counts and every result's thumbnail and category
 * color from this file, so they need nothing inlined into each page.
 *
 * It used to be inlined into every page by SearchDialog, which put 44 KB of
 * JSON on each page. As a prerendered file it is fetched once and cached.
 * Entries are newest first.
 */
const GENERIC_THUMB = '/images/blog/thumbnails/tn.generic.webp';
const WORDS_PER_MINUTE = 200;
const toneOf = new Map(CATEGORIES.map((category) => [category.name, category.tone]));

export const GET: APIRoute = async () => {
  const articles = await getCollection('articles', ({ data }) => !data.preview && (import.meta.env.DEV || !data.draft));
  const catalog = articles
    .toSorted((a, b) => (b.data.date?.valueOf() ?? 0) - (a.data.date?.valueOf() ?? 0))
    .map((article) => {
      const d = article.data.date ? new Date(article.data.date) : null;
      const valid = d && !isNaN(d.getTime());
      const words = (article.body ?? '').replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean).length;

      return {
        url: `/blogs/${article.id}/`,
        title: article.data.title,
        description: article.data.description || '',
        category: article.data.category,
        tone: toneOf.get(article.data.category) ?? null,
        tags: article.data.tags || [],
        date: valid
          ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
          : '',
        iso: valid ? d.toISOString().slice(0, 10) : '',
        minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
        thumb: blogArtwork[article.id]?.thumbnail ?? article.data.thumbnail ?? GENERIC_THUMB
      };
    });

  return new Response(JSON.stringify(catalog), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
};
