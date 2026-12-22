/* The front page YouTube section: the channel library with the newest
   lectures picked out for the list beside the player. Build time only. */
import { channelLibrary, type ChannelLibrary, type VideoCard } from './youtube-library';

/* The list is the newest lectures, so it follows the channel without an edit
   here. */
const NEWEST_LENGTH = 4;
/** Videos shorter than this are clips and replies, not lectures. */
const MIN_LECTURE_SECONDS = 5 * 60;

export interface YoutubeFigure extends ChannelLibrary {
  newest: VideoCard[];
}

export function youtubeFigure(): YoutubeFigure {
  const library = channelLibrary();
  const newest = library.videos
    .filter((video) => video.id !== library.featured.id && video.seconds >= MIN_LECTURE_SECONDS)
    .slice(0, NEWEST_LENGTH);
  if (newest.length < NEWEST_LENGTH) throw new Error(`Front page: fewer than ${NEWEST_LENGTH} lectures besides the featured one.`);
  return { ...library, newest };
}
