/**
 * What the site knows about a cited video, for any card that shows one.
 * Running time, views and date come from src/data/site/youtube-meta.json when
 * the video is one of the channel's own (refreshed by `npm run sync:youtube`).
 */
import youtubeMeta from '../data/site/youtube-meta.json' with { type: 'json' };
import { formatDuration, formatViews } from './article-text.ts';

interface VideoMeta {
  id: string;
  title: string;
  publishedAt?: string;
  durationSeconds?: number;
  views?: number;
}

export interface YouTubeVideo {
  id: string;
  /** Seconds in, as the link gave it, or an empty string. */
  start: string;
  watchUrl: string;
  title?: string;
  /** "30:12", or an empty string. */
  duration: string;
  /** "2.7K views", or an empty string. */
  views: string;
  /** "15 Jan 2025", or an empty string. */
  published: string;
}

function parse(raw: string): { id: string; start: string } {
  try {
    const source = new URL(raw);
    const start = source.searchParams.get('t')?.replace('s', '') ?? '';
    const id = source.hostname.includes('youtu.be')
      ? source.pathname.replace('/', '')
      : source.searchParams.get('v') ?? source.pathname.split('/embed/')[1] ?? '';
    return { id, start };
  } catch {
    return { id: raw, start: '' };
  }
}

export function youtubeVideo(url: string): YouTubeVideo {
  const { id, start } = parse(url);
  const meta = (youtubeMeta.videos as VideoMeta[]).find((video) => video.id === id);
  return {
    id,
    start,
    watchUrl: `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`,
    title: meta?.title,
    duration: formatDuration(meta?.durationSeconds),
    views: formatViews(meta?.views),
    published: meta?.publishedAt
      ? new Date(meta.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
      : '',
  };
}
