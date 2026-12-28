/**
 * Shared SEO constants and JSON-LD builders.
 *
 * Everything here emits a single connected `@graph` per page rather than a pile
 * of standalone snippets. The `@id` cross-references are the point: answer
 * engines resolve entities (this Organization, this WebSite, this Person) across
 * pages, and a graph tells them the article, its author and its publisher are
 * the same entities they saw elsewhere on the site. Disconnected snippets do not.
 */

export const SITE = {
  url: 'https://hadithcriticblog.com',
  name: 'HadithCritic',
  tagline: 'Verification Over Reputation',
  description:
    'Independent historical criticism of hadith literature: isnad analysis, transmission history, manuscript evidence, and source-level study of early Islamic reports.',
  logo: '/images/brand/hc-logo-transparent-512.png',
  lang: 'en',
  social: [
    'https://x.com/HadithCritic',
    'https://www.youtube.com/@HadithCritic',
    'https://github.com/HadithCritic/HadithCriticBlog'
  ]
} as const;

/** Stable @id anchors so every page points at the same entity nodes. */
export const ID = {
  org: `${SITE.url}/#organization`,
  site: `${SITE.url}/#website`,
  author: `${SITE.url}/#author`
} as const;

import { DESTINATION_CARDS, HADITH_CARDS } from './og-cards';

/**
 * Pages are served at their trailing-slash URL: the static host answers
 * `/blogs/x` with a 307 to `/blogs/x/`. A canonical or structured-data URL
 * without the slash therefore names a redirect rather than the page, so every
 * page URL is normalized here. Paths whose last segment has an extension
 * (`/rss.xml`, `/og/x.jpg`) are files and are left alone.
 */
export function withTrailingSlash(url: string): string {
  const parsed = new URL(url, SITE.url);
  const last = parsed.pathname.split('/').pop() ?? '';
  if (!parsed.pathname.endsWith('/') && !last.includes('.')) parsed.pathname += '/';
  return parsed.href;
}

const abs = (path: string) => withTrailingSlash(new URL(path, SITE.url).href);

/**
 * Social preview cards.
 *
 * Generated at build time by scripts/og/build-og-images.mjs and committed under
 * public/og as 1200×630 JPEGs, with a matching title for each destination.
 */
const CATEGORY_CARDS = new Set([
  'origins-early-history',
  'transmission-narrators',
  'prophecies-eschatology',
  'theology-epistemology'
]);

export const OG = {
  default: '/og/default.jpg',
  blogs: '/og/blogs.jpg',
  projects: '/og/projects.jpg',
  youtube: '/og/youtube.jpg',
  contact: '/og/contact.jpg',
  resources: '/og/resources.jpg',
  legal: '/og/legal.jpg',
  corpus: '/og/hadith.jpg',
  tafsir: '/og/tafsir.jpg',
  atlas: '/og/atlas.jpg',
  icma: '/og/icma.jpg',
  qiraat: '/og/qiraat.jpg',
  variants: '/og/variants.jpg',
  category: (slug?: string | null) =>
    slug && CATEGORY_CARDS.has(slug) ? `/og/category/${slug}.jpg` : OG.blogs,
  /** Falls back to the corpus card for a hadith text added after the cards were generated. */
  hadithText: (slug: string) => (HADITH_CARDS.has(slug) ? `/og/hadith/${slug}.jpg` : OG.corpus)
} as const;

export function destinationCard(pathname: string): string | undefined {
  let route = pathname.replace(/\/+$/, '') || '/';
  try {
    route = decodeURI(route);
  } catch {
    return undefined;
  }
  if (Object.hasOwn(DESTINATION_CARDS, route)) return DESTINATION_CARDS[route];

  // Numbered pages use the book's card. Commentary passages use the surah card.
  const book = route.match(/^\/projects\/(?:hadith|history)\/[^/]+(?=\/)/)?.[0];
  if (book) return DESTINATION_CARDS[book];
  const surah = route.match(/^\/projects\/tafsir\/[^/]+\/(\d+)(?:\/|$)/)?.[1];
  if (surah) return DESTINATION_CARDS[`/projects/tafsir/tabari/${surah}`];
  return undefined;
}

export type Graph = Record<string, unknown>;

/**
 * The publisher entity. `sameAs` is what lets an engine connect this site to the
 * YouTube channel and X account as one identity rather than three unrelated
 * sources.
 */
export function organization(): Graph {
  return {
    '@type': 'Organization',
    '@id': ID.org,
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    logo: {
      '@type': 'ImageObject',
      '@id': `${SITE.url}/#logo`,
      url: abs(SITE.logo),
      contentUrl: abs(SITE.logo),
      caption: SITE.name
    },
    image: { '@id': `${SITE.url}/#logo` },
    sameAs: [...SITE.social],
    knowsAbout: [
      'Hadith studies',
      'Isnad criticism',
      "'Ilm al-rijal",
      'Early Islamic history',
      'Quranic studies',
      'Historical criticism',
      'Manuscript transmission'
    ]
  };
}

export function website(): Graph {
  return {
    '@type': 'WebSite',
    '@id': ID.site,
    url: SITE.url,
    name: SITE.name,
    description: SITE.description,
    publisher: { '@id': ID.org },
    inLanguage: SITE.lang,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE.url}/blogs?q={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    }
  };
}

export function author(name: string): Graph {
  const isHouse = name === SITE.name;
  return {
    '@type': 'Person',
    '@id': isHouse ? ID.author : `${SITE.url}/#author-${encodeURIComponent(name)}`,
    name,
    ...(isHouse ? { url: SITE.url, sameAs: [...SITE.social] } : {}),
    ...(isHouse ? { affiliation: { '@id': ID.org } } : {})
  };
}

export interface Crumb {
  name: string;
  url: string;
}

export function breadcrumbs(trail: Crumb[], pageUrl: string): Graph {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: trail.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: abs(c.url)
    }))
  };
}

export function webPage(opts: {
  url: string;
  title: string;
  description: string;
  hasBreadcrumb?: boolean;
  datePublished?: string;
  dateModified?: string;
}): Graph {
  return {
    '@type': 'WebPage',
    '@id': `${opts.url}#webpage`,
    url: opts.url,
    name: opts.title,
    description: opts.description,
    isPartOf: { '@id': ID.site },
    inLanguage: SITE.lang,
    ...(opts.hasBreadcrumb ? { breadcrumb: { '@id': `${opts.url}#breadcrumb` } } : {}),
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
    ...(opts.dateModified ? { dateModified: opts.dateModified } : {})
  };
}

/**
 * ScholarlyArticle rather than BlogPosting: this is source-critical research with
 * citations, and the type signals that to anything reading the graph.
 */
export function scholarlyArticle(opts: {
  url: string;
  title: string;
  description: string;
  authorName: string;
  datePublished: string;
  dateModified?: string;
  image?: string;
  section?: string;
  keywords?: string[];
  wordCount?: number;
  about?: string[];
}): Graph {
  return {
    '@type': 'ScholarlyArticle',
    '@id': `${opts.url}#article`,
    isPartOf: { '@id': `${opts.url}#webpage` },
    mainEntityOfPage: { '@id': `${opts.url}#webpage` },
    headline: opts.title,
    name: opts.title,
    description: opts.description,
    url: opts.url,
    author: { '@id': author(opts.authorName)['@id'] as string },
    publisher: { '@id': ID.org },
    datePublished: opts.datePublished,
    dateModified: opts.dateModified ?? opts.datePublished,
    inLanguage: SITE.lang,
    isAccessibleForFree: true,
    ...(opts.image ? { image: abs(opts.image) } : {}),
    ...(opts.section ? { articleSection: opts.section } : {}),
    ...(opts.keywords?.length ? { keywords: opts.keywords.join(', ') } : {}),
    ...(opts.wordCount ? { wordCount: opts.wordCount } : {}),
    ...(opts.about?.length
      ? { about: opts.about.map((t) => ({ '@type': 'Thing', name: t })) }
      : {})
  };
}

/** Serialize a set of nodes as one connected graph document. */
export function graph(nodes: Graph[]): string {
  // JSON is embedded in a script element: a title containing </script> must
  // remain data rather than terminate the element in the HTML parser.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
}

/**
 * A topic hub. `mainEntity` as an ItemList is what lets an engine read the page
 * as "here is the full set of studies on this topic" rather than as a list of
 * links it has to infer meaning from.
 */
export function collectionPage(opts: {
  url: string;
  title: string;
  description: string;
  about?: string[];
  items: { name: string; url: string }[];
}): Graph {
  return {
    '@type': 'CollectionPage',
    '@id': `${opts.url}#webpage`,
    url: opts.url,
    name: opts.title,
    description: opts.description,
    isPartOf: { '@id': ID.site },
    inLanguage: SITE.lang,
    breadcrumb: { '@id': `${opts.url}#breadcrumb` },
    ...(opts.about?.length
      ? { about: opts.about.map((t) => ({ '@type': 'Thing', name: t })) }
      : {}),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.items.length,
      itemListElement: opts.items.map((it, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: it.name,
        url: abs(it.url)
      }))
    }
  };
}
