/* The hadith corpus figures on the front page: where the compilers worked,
   for the map, and one narration set out in full, for the facing-text card.
   Read from the hadith library, the map outline built by
   scripts/site/build-home-map.mjs and featured-narration.json.
   Build time only; home-data.ts gathers it with the other figures. */
import { LIBRARY_TEXTS, loadText, pageHref, textHref, type LibraryText } from './hadith-library';
import { pagesOf } from './hadith-pages';
import { centuryOf } from './hijri';
import { REGION_PLACES, type CompilerRegion, type LabelSide } from '../data/hadith/compiler-regions';
import homeMap from '../data/site/home-map.json';
import featured from '../data/hadith/featured-narration.json';
import { projectPoint, requireCount, sum } from './home-data-core';
import { arabicNames, englishNames } from '../../scripts/hadith/lib/chain-from-isnad.mjs';

export interface MapCompiler {
  name: string;
  texts: number;
  /** None for a compiler whose text is continuous prose. */
  reports: number;
  century: number;
}

export interface MapRegion {
  key: CompilerRegion;
  name: string;
  city: string;
  /** Position on the map as percentages of its width and height. */
  x: number;
  y: number;
  label?: LabelSide;
  /** The region's color on the map. */
  color: string;
  texts: number;
  reports: number;
  centuries: number[];
  compilers: MapCompiler[];
}

export interface CompilerMapFigure {
  width: number;
  height: number;
  land: string;
  source: string;
  regions: MapRegion[];
  centuries: number[];
  /** Texts in the library, each placed where its compiler worked. */
  total: number;
}

export interface ChainLink {
  en: string;
  ar: string;
}

export interface NarrationFigure {
  collection: string;
  compiler: string;
  /** The compiler's name in Arabic, where the figure gives one. */
  compilerAr?: string;
  number: string;
  citation: string;
  /** The collection's page, where the collection is in the library. */
  href?: string;
  /** From the compiler's teacher up to the earliest narrator, as the edition prints it. */
  chain: ChainLink[];
  matnAr: string;
  matnEn: string;
}

const centuriesOf = (texts: LibraryText[]): number[] =>
  [...new Set(texts.map((text) => centuryOf(text.died)))].sort((a, b) => a - b);

function regionFigure(key: CompilerRegion, texts: LibraryText[]): MapRegion {
  const place = REGION_PLACES[key];
  const names = [...new Set(texts.map((text) => text.compiler))];
  const compilers = names.map((name) => {
    const own = texts.filter((text) => text.compiler === name);
    return { name, texts: own.length, reports: sum(own.map((text) => text.reports)), century: centuryOf(own[0].died) };
  });
  return {
    key,
    name: place.name,
    city: place.city,
    ...projectPoint(place.lon, place.lat, homeMap.frame),
    label: place.label,
    color: place.color,
    texts: texts.length,
    reports: sum(texts.map((text) => text.reports)),
    centuries: centuriesOf(texts),
    compilers: compilers.sort((a, b) => b.reports - a.reports),
  };
}

export function compilerMap(): CompilerMapFigure {
  const regions = (Object.keys(REGION_PLACES) as CompilerRegion[]).flatMap((key) => {
    const own = LIBRARY_TEXTS.filter((text) => text.region === key);
    return own.length ? [regionFigure(key, own)] : [];
  });
  const placed = sum(regions.map((region) => region.texts));
  if (placed !== LIBRARY_TEXTS.length) throw new Error('Compiler map: a text in library.json names a region that is not in compiler-regions.ts.');
  return {
    width: homeMap.width,
    height: homeMap.height,
    land: homeMap.land,
    source: homeMap.source,
    regions,
    centuries: centuriesOf(LIBRARY_TEXTS),
    total: requireCount('library texts', LIBRARY_TEXTS.length),
  };
}

interface ExportEntry {
  id: string;
  number?: string;
  citation?: string;
  isnad_ar?: string;
  matn_ar?: string;
  isnad_en?: string;
  matn_en?: string;
}

/** The narration the facing-text card and the corpus plate show: short, with a
 *  chain the isnad reader divides cleanly in both languages. It is kept in a
 *  file of its own, so it does not depend on what is in the library. */
export function featuredNarration(): NarrationFigure {
  return {
    ...entryFigure(featured.collection, featured.title_en, featured.entry, 'Front page narration'),
    compiler: featured.compiler,
    compilerAr: featured.compiler_ar,
  };
}

/** The report on writing and narrating from the Prophet, with Hammām's aside. */
export function writingHadithNarration(): NarrationFigure {
  const slug = 'sahih-muslim';
  const reportId = '054-00111';
  const title = 'Ṣaḥīḥ Muslim';
  const { sections } = loadText(slug);
  const section = sections.find(({ records }) => records.some(({ id }) => id === reportId));
  const record = section?.records.find(({ id }) => id === reportId);
  const page = pagesOf(sections).find(({ chapters }) => chapters.some((chapter) => chapter.section === section));
  const isnad = record?.parts.find(({ type }) => type === 'isnad');
  if (!record?.vol || !record.page || !record.label || !page || !isnad) {
    throw new Error(`Featured report: ${slug} #${reportId} is missing its edition reference, reader page or chain.`);
  }
  const body = record.parts.filter(({ type }) => type === 'matn' || type === 'remark');
  return {
    ...entryFigure(slug, title, {
      id: record.id,
      number: record.label,
      citation: `${title} · ${record.vol}:${record.page}`,
      isnad_ar: isnad.ar,
      isnad_en: isnad.en,
      matn_ar: body.map(({ type, ar }) => type === 'remark' ? `(${ar})` : ar).join(' '),
      matn_en: body.map(({ en }) => en).join(' '),
    }, 'Featured writing report'),
    compiler: 'Muslim ibn al-Ḥajjāj',
    compilerAr: 'مسلم بن الحجاج',
    href: `${pageHref(slug, page.n)}#${record.anchor}`,
  };
}

/** One narration with its chain divided into names in both languages. Fails the
 *  build, naming `owner`, if the chain does not divide the same way in both. */
function entryFigure(slug: string, title: string, entry: ExportEntry, owner: string): Omit<NarrationFigure, 'compiler'> {
  const fail = (why: string): never => {
    throw new Error(`${owner} ${slug} #${entry.id}: ${why}. Pick another entry.`);
  };
  if (!entry.isnad_ar || !entry.isnad_en || !entry.matn_ar || !entry.matn_en) return fail('missing its isnad or matn');

  const ar: string[] | null = arabicNames(entry.isnad_ar);
  const en: string[] | null = englishNames(entry.isnad_en);
  if (!ar || !en || ar.length !== en.length) return fail('its chain does not divide the same way in both languages');

  return {
    collection: title,
    number: entry.number ?? entry.id,
    citation: entry.citation ?? title,
    href: LIBRARY_TEXTS.some((text) => text.slug === slug) ? textHref(slug) : undefined,
    chain: en.map((name, index) => ({ en: name, ar: ar[index] })),
    matnAr: entry.matn_ar,
    matnEn: entry.matn_en,
  };
}
