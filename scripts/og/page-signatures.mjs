/**
 * Signatures for the cards of the pages that carry no
 * art: Resources, YouTube, Contact and Privacy and terms. Each one is drawn
 * from the page's own opening, so the card and the page look alike.
 */

import fs from 'node:fs';
import { channelSkyline } from '../../src/lib/channel-skyline.ts';
import { shelfGroups, spineThickness } from '../../src/lib/resource-shelf.ts';
import { C, W, div, text } from './kit.mjs';

/* The colors the YouTube page gives each kind of video (lecture-player.css). */
const KIND_COLOR = { lecture: '#8a2b3b', debate: '#29303f', short: '#96611a' };
const SHORT_SECONDS = 180;

const sheet = (width, children) => div({ flexDirection: 'column', width: `${width}px`, padding: '30px 34px', background: C.parchment }, children);

/** Resources: the shelf, one spine for each entry, as thick as its entry is long. */
export function catalogShelf(studies) {
  const { videos } = JSON.parse(fs.readFileSync('src/data/site/youtube-meta.json', 'utf8'));
  const groups = shelfGroups({ studies, videos: videos.length });
  const heights = { PDF: 182, GitBook: 172, Video: 152, Channel: 142, Blog: 126, Tool: 146 };
  const rule = (edge) => div({ position: 'absolute', left: '0px', right: '0px', [edge]: '9px', height: '2px', background: 'rgba(242,235,220,0.5)' });
  const spine = (entry, ink) => div({ position: 'relative', flexGrow: spineThickness(entry), flexBasis: '0px', height: `${heights[entry.tag]}px`, marginRight: '3px', background: ink }, [rule('top'), rule('bottom')]);
  const board = (shelf) => div({ flexDirection: 'column', width: '100%' }, [
    div({ alignItems: 'flex-end', height: '190px', padding: '0 8px' }, shelf.map((group, index) =>
      div({ flexGrow: group.entries.reduce((total, entry) => total + spineThickness(entry), 0), flexBasis: '0px', alignItems: 'flex-end', marginLeft: index ? '20px' : '0px' }, group.entries.map((entry) => spine(entry, group.ink))))),
    div({ width: '100%', height: '9px', background: '#cdb98f' })
  ]);
  return div({ flexDirection: 'column', gap: '14px', width: '590px', padding: '16px 24px 28px', background: C.parchment }, [board(groups.slice(0, 2)), board(groups.slice(2))]);
}

/** YouTube: the channel as a skyline, a bar per video, oldest first. */
export function channelSkylineCard() {
  const { videos } = JSON.parse(fs.readFileSync('src/data/site/youtube-meta.json', 'utf8'));
  const kindOf = (video) => (/\(debat/i.test(video.title) ? 'debate' : video.durationSeconds < SHORT_SECONDS ? 'short' : 'lecture');
  const { bars } = channelSkyline(videos.filter((video) => video.durationSeconds > 0)
    .map((video) => ({ iso: video.publishedAt, seconds: video.durationSeconds, views: video.views, kind: kindOf(video) })));
  const [width, height] = [540, 300];
  return sheet(width + 68, [
    div({ alignItems: 'flex-end', width: `${width}px`, height: `${height}px`, borderBottom: `2px solid ${C.ink}` }, bars.map((bar) =>
      div({ width: `${(bar.width / 100) * width - 1}px`, height: `${(bar.height / 100) * height}px`, marginRight: '1px', background: KIND_COLOR[bar.video.kind] })
    ))
  ]);
}

/** Contact: the head of the letter, with a topic chosen, over ruled lines. */
export function letterHead() {
  const line = { fontFamily: 'Cormorant', fontWeight: 600, fontSize: 34, lineHeight: 1.2, whiteSpace: 'nowrap', flexShrink: 0 };
  return sheet(500, [
    div({ alignItems: 'center', gap: '12px' }, [
      text({ ...line, color: C.ink }, 'I am writing with'),
      text({ ...line, padding: '0 10px 4px', background: C.ink, color: C.parchment }, 'a correction')
    ]),
    div({ flexDirection: 'column', marginTop: '18px' }, Array.from({ length: 6 }, () =>
      div({ width: '100%', height: '36px', borderBottom: '1px solid rgba(26,23,21,0.28)' })))
  ]);
}

/** Privacy and terms: what a reader does here, and who receives it. */
export function dataTable() {
  const rows = [
    ['read a page', 'Cloudflare, Google'],
    ['write a message', 'Web3Forms'],
    ['subscribe', 'Resend'],
    ['play a video', 'YouTube']
  ];
  const head = (value) => text({ fontFamily: 'Plex', fontWeight: 600, fontSize: 17, color: C.inkSoft }, value);
  return sheet(480, [
    div({ justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid rgba(26,23,21,0.55)' }, [head('When you'), head('Who receives it')]),
    ...rows.map(([when, who]) =>
      div({ justifyContent: 'space-between', alignItems: 'baseline', padding: '12px 0', borderBottom: '1px solid rgba(26,23,21,0.2)' }, [
        text({ fontFamily: 'Cormorant', fontWeight: 600, fontSize: 30, lineHeight: 1.1, color: C.ink }, when),
        text({ fontFamily: 'Plex', fontWeight: 500, fontSize: 19, color: C.inkSoft }, who)
      ]))
  ]);
}
