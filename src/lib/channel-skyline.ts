/* The YouTube channel drawn as a skyline: a bar for every video, oldest
   first, as wide as the video is long and as tall as it is watched. Pure
   arithmetic, so it can be tested without the channel snapshot. */

export interface SkylineVideo {
  /** YYYY-MM-DD. */
  iso: string;
  seconds: number;
  views: number;
}

export interface SkylineBar<T extends SkylineVideo> {
  video: T;
  /** Percent of the skyline's width. */
  width: number;
  /** Percent of its height. */
  height: number;
}

/** Where a year's first video starts, as a percent of the skyline's width. */
export interface YearMark {
  year: string;
  start: number;
}

export interface Skyline<T extends SkylineVideo> {
  bars: SkylineBar<T>[];
  years: YearMark[];
}

/* A one-minute clip is 0.1% of the channel, too thin to see or point at, so
   every bar gets this much first and the rest is shared out by length. */
const MIN_WIDTH = 0.55;
/* One video has six times the views of any other. The square root keeps the
   order of the bars and leaves the rest tall enough to compare. */
const MIN_HEIGHT = 6;

export function channelSkyline<T extends SkylineVideo>(videos: readonly T[]): Skyline<T> {
  const ordered = [...videos].sort((a, b) => a.iso.localeCompare(b.iso));
  const seconds = ordered.reduce((sum, video) => sum + video.seconds, 0);
  const mostViews = Math.max(...ordered.map((video) => video.views), 1);
  const shared = 100 - MIN_WIDTH * ordered.length;
  const bars = ordered.map((video) => ({
    video,
    width: MIN_WIDTH + (shared * video.seconds) / seconds,
    height: Math.max(MIN_HEIGHT, Math.sqrt(video.views / mostViews) * 100),
  }));

  const years: YearMark[] = [];
  let start = 0;
  for (const { video, width } of bars) {
    const year = video.iso.slice(0, 4);
    if (years.at(-1)?.year !== year) years.push({ year, start });
    start += width;
  }
  return { bars, years };
}
