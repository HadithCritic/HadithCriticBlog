import palettes from '../data/hadith/hero-palettes.json';

/** The non-general works retain their original dither layout, with their own colors. */
export function hadithHeroGround(slug: string) {
  const stops = (palettes as Record<string, string[] | undefined>)[slug];
  return stops ? { slug, end: stops[4], light: stops[4] } : undefined;
}
