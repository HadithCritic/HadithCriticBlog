/* The resources catalog made ready for /resources: every entry with the
   length its shelf spine and its bar are drawn from. Build time only. */
import { RESOURCE_CATEGORIES, type Category, type Resource } from '../data/site/resources.ts';
import { formatCount } from './home-data-core.ts';

export interface ShelfEntry extends Resource {
  id: string;
  spineTitle: string;
  /** A page of this site, which opens in the same tab. */
  own: boolean;
  /** The length in its kind's unit; undefined where the source gives none. */
  length?: number;
  unit: string;
  /** "491 pages"; undefined where the source gives no length. */
  measure?: string;
  /** This length against the longest of its kind, 0 to 1. */
  share: number;
  /** The channel's handle, the site's address or the place it is found. */
  place: string;
  search: string;
}

export interface ShelfGroup extends Omit<Category, 'items'> {
  kind: Resource['tag'];
  /** Reads at AA on the paper, and under the paper's own color. */
  ink: string;
  entries: ShelfEntry[];
}

const INK: Record<Resource['tag'], string> = {
  PDF: '#7d2b38',
  GitBook: '#1d5f68',
  Video: '#8a5210',
  Channel: '#5d3a72',
  Blog: '#33507f',
  Tool: '#4c5b22',
};

const UNIT: Record<Resource['tag'], [one: string, many: string]> = {
  PDF: ['page', 'pages'],
  GitBook: ['page', 'pages'],
  Video: ['minute', 'minutes'],
  Channel: ['video', 'videos'],
  Blog: ['post', 'posts'],
  Tool: ['', ''],
};

/** "44:25" and "1:32:46" to the nearest whole minute. */
export function minutesOf(clock: string): number {
  const parts = clock.split(':').map(Number);
  if (parts.length < 2 || parts.some(Number.isNaN)) throw new Error(`Resources: "${clock}" is not a running time.`);
  return Math.round(parts.reduce((total, part) => total * 60 + part, 0) / 60);
}

/** What this site itself has published, for its own two entries. */
export interface OwnCounts {
  studies: number;
  videos: number;
}

const slugOf = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function lengthOf(item: Resource, own: OwnCounts): number | undefined {
  if (item.href === '/youtube/') return own.videos;
  if (item.href === '/blogs/') return own.studies;
  if (item.tag === 'PDF') return item.pages;
  if (item.tag === 'Video') return item.meta ? minutesOf(item.meta) : undefined;
  return item.extent;
}

function placeOf(item: Resource): string {
  if (item.href.startsWith('/')) return 'On this site';
  if (item.meta && item.tag !== 'Video') return item.meta;
  const url = new URL(item.href);
  return url.pathname.match(/^\/(@[^/]+)/)?.[1] ?? url.hostname.replace(/^www\./, '');
}

/** The catalog in order. */
export function shelfGroups(own: OwnCounts): ShelfGroup[] {
  return RESOURCE_CATEGORIES.map(({ items, ...category }) => {
    const kind = items[0].tag;
    const lengths = items.map((item) => lengthOf(item, own));
    const longest = Math.max(1, ...lengths.map((length) => length ?? 0));
    const entries = items.map((item, index): ShelfEntry => {
      const length = lengths[index];
      const unit = UNIT[item.tag][length === 1 ? 0 : 1];
      return {
        ...item,
        id: `${category.id}-${slugOf(item.title)}`,
        spineTitle: item.spine ?? item.title,
        own: item.href.startsWith('/'),
        length,
        unit,
        measure: length === undefined ? undefined : `${formatCount(length)} ${unit}`,
        share: (length ?? 0) / longest,
        place: placeOf(item),
        search: `${item.title} ${item.description} ${category.title} ${item.tag}`.toLowerCase(),
      };
    });
    return { ...category, kind, ink: INK[kind], entries };
  });
}

/** How thick a spine stands: 1 for the shortest possible, 2.5 for the longest of its kind. */
export const spineThickness = (entry: ShelfEntry): number => Number((1 + entry.share * 1.5).toFixed(3));

/** One entry by its title, for a link that names it; a missing one fails the build. */
export function shelfEntry(groups: ShelfGroup[], title: string): ShelfEntry {
  const entry = groups.flatMap((group) => group.entries).find((item) => item.title === title);
  if (!entry) throw new Error(`Resources: no entry titled "${title}" in src/data/site/resources.ts.`);
  return entry;
}

/** The lengths of these kinds added up. */
export function totalLength(groups: ShelfGroup[], kinds: Array<Resource['tag']>): number {
  return groups
    .filter((group) => kinds.includes(group.kind))
    .flatMap((group) => group.entries)
    .reduce((total, entry) => total + (entry.length ?? 0), 0);
}
