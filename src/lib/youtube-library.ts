/* The channel's videos for the YouTube page and the front page, read from the
   channel snapshot that npm run sync:youtube writes
   (src/data/site/youtube-meta.json). Build time only. Both pages are set in
   type and load nothing from YouTube until a video is played, so the videos
   carry no thumbnails here. */
import youtubeMeta from '../data/site/youtube-meta.json';
import { clockTime, requireCount } from './home-data-core';

export const CHANNEL_URL = 'https://www.youtube.com/@HadithCritic';

/** The lecture the page opens on; the front page features the same one. */
export const FEATURED_VIDEO = 'HWHjCfaPn_0';

/** Clips and replies run under this; anything longer is a lecture. */
const SHORT_SECONDS = 3 * 60;

export type VideoKind = 'lecture' | 'debate' | 'short';

export const VIDEO_KINDS: { id: VideoKind; label: string }[] = [
  { id: 'lecture', label: 'Lectures' },
  { id: 'debate', label: 'Debates' },
  { id: 'short', label: 'Shorts' },
];

export interface VideoCard {
  id: string;
  title: string;
  kind: VideoKind;
  kindLabel: string;
  href: string;
  iso: string;
  date: string;
  /** Milliseconds since the epoch, for sorting in the page. */
  timestamp: number;
  seconds: number;
  duration: string;
  views: number;
}

type Video = (typeof youtubeMeta.videos)[number];

const KIND_LABEL: Record<VideoKind, string> = { lecture: 'Lecture', debate: 'Debate', short: 'Short' };

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function videoKind(video: Pick<Video, 'title' | 'durationSeconds'>): VideoKind {
  if (/\(debat/i.test(video.title)) return 'debate';
  return video.durationSeconds < SHORT_SECONDS ? 'short' : 'lecture';
}

function card(video: Video): VideoCard {
  const kind = videoKind(video);
  return {
    id: video.id,
    /* A debate's label already says so; the title drops its "(Debate)". */
    title: kind === 'debate' ? video.title.replace(/\s*\(debate\)\s*$/i, '').trim() : video.title.trim(),
    kind,
    kindLabel: KIND_LABEL[kind],
    href: `https://www.youtube.com/watch?v=${video.id}`,
    iso: video.publishedAt.slice(0, 10),
    date: formatDate(video.publishedAt),
    timestamp: Date.parse(video.publishedAt),
    seconds: video.durationSeconds,
    duration: clockTime(video.durationSeconds),
    views: video.views,
  };
}

/** "12 hours 25 minutes", rounded to the minute. */
export function runningTime(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const part = (value: number, unit: string) => (value ? `${value} ${unit}${value === 1 ? '' : 's'}` : '');
  return [part(hours, 'hour'), part(rest, 'minute')].filter(Boolean).join(' ');
}

/** "3,855 views". */
export const viewsText = (views: number): string => `${views.toLocaleString('en-US')} ${views === 1 ? 'view' : 'views'}`;

/** A video's date, length and views on one line, as the player's caption gives them. */
export const videoMeta = (video: VideoCard): string => `${video.date} · ${video.duration} · ${viewsText(video.views)}`;

export interface ChannelLibrary {
  /** The channel's own totals and the day they were read. */
  channel: { subscribers: number; views: number; asOf: { iso: string; date: string } };
  featured: VideoCard;
  /** Every published video, newest first. A stream with no recording is left out. */
  videos: VideoCard[];
  counts: Record<VideoKind | 'all', number>;
  /** All of the videos end to end, such as "12 hours 26 minutes". */
  running: string;
}

export function channelLibrary(): ChannelLibrary {
  const videos = youtubeMeta.videos
    .filter((video) => video.durationSeconds > 0)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map(card);
  const featured = videos.find((video) => video.id === FEATURED_VIDEO);
  if (!featured) throw new Error(`YouTube page: video ${FEATURED_VIDEO} is not in youtube-meta.json. Run npm run sync:youtube.`);
  const count = (kind: VideoKind) => videos.filter((video) => video.kind === kind).length;
  const { channel, fetchedAt } = youtubeMeta;
  return {
    channel: {
      subscribers: requireCount('YouTube subscribers', channel.subscribers),
      views: requireCount('YouTube views', channel.views),
      asOf: { iso: fetchedAt.slice(0, 10), date: formatDate(fetchedAt) },
    },
    featured,
    videos,
    counts: { all: videos.length, lecture: count('lecture'), debate: count('debate'), short: count('short') },
    running: runningTime(videos.reduce((sum, video) => sum + video.seconds, 0)),
  };
}
