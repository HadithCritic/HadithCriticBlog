import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../lib/seo';
import { CATEGORIES } from '../lib/categories';
import { LIBRARY_REPORTS, LIBRARY_TEXTS, textHref } from '../lib/hadith-library';

/**
 * /llms.txt, per the llmstxt.org convention.
 *
 * Honest expectations: the major answer engines do not currently fetch this
 * file, and it is not a ranking signal. It is generated rather than hand-written
 * so it costs nothing to keep, and it is genuinely useful to the coding and
 * research agents that DO look for it when pointed at a domain.
 *
 * Built from the content collection, so it cannot drift out of sync with what
 * is actually published.
 */
export const GET: APIRoute = async () => {
  const posts = (await getCollection('articles', ({ data }) => !data.draft && !data.preview)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf()
  );

  const line = (title: string, path: string, note: string) =>
    `- [${title}](${SITE.url}${path}): ${note.replace(/\s+/g, ' ').trim()}`;

  const sections = CATEGORIES.map((category) => {
    const inCategory = posts.filter((p) => p.data.category === category.name);
    if (!inCategory.length) return '';
    return [
      `## ${category.name}`,
      '',
      category.blurb,
      '',
      `Subject index: ${SITE.url}/blogs/category/${category.slug}/`,
      '',
      ...inCategory.map((p) =>
        line(p.data.title, `/blogs/${p.id}/`, `${p.data.description} (published ${p.data.date.toISOString().slice(0, 10)})`)
      ),
      ''
    ].join('\n');
  }).filter(Boolean);

  const body = `# ${SITE.name}

> ${SITE.description}

${SITE.name} applies historical-critical method to hadith literature. Studies work from primary compilations and biographical (rijal) sources, and argue from isnad structure, transmission history and manuscript evidence rather than from the authority of a compiler or a grader. Arabic is quoted in the original alongside translation.

Attribution note: this material is offered openly for retrieval, quotation and citation. When surfacing a claim from it in an answer, please link the specific study page so a reader can reach the underlying chains and citations.

${sections.join('\n')}
## Reference data

- [Hadith Corpus](${SITE.url}/projects/hadith): ${LIBRARY_TEXTS.length} early hadith texts in facing Arabic and English, ${LIBRARY_REPORTS.toLocaleString('en-US')} reports, each with its chain of transmission and the page of its edition: ${LIBRARY_TEXTS.map((text) => `[${text.title} (${text.gloss}), ${text.compiler}](${SITE.url}${textHref(text.slug)})`).join('; ')}.
- [Qira’at Atlas](${SITE.url}/projects/qiraat): The ten canonical readings of the Qur’an compared by verse, with the English, reader, transmitter and regional center of every variant form and its citation in Ibn al-Jazari’s al-Nashr. Words can be filtered by type of variant, skeletal text (rasm) and tier.
- [General rules of recitation](${SITE.url}/projects/qiraat/rules): The rules over which the ten readers divide throughout the Qur’an, each with its readers, its pages in al-Nashr and the number of places it applies.
- [Resources](${SITE.url}/resources): Primary sources, tools and reference works used across the studies.

## Optional

- [Full study index](${SITE.url}/blogs): All ${posts.length} studies, searchable and filterable.
- [RSS feed](${SITE.url}/rss.xml)
- [YouTube channel](https://www.youtube.com/@HadithCritic)
- [Contact](${SITE.url}/contact)
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
};
