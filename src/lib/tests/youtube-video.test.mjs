import { test } from 'node:test';
import assert from 'node:assert/strict';
import { youtubeVideo } from '../youtube-video.ts';

test('every form of a YouTube link gives the same video and start time', () => {
  for (const url of ['https://www.youtube.com/watch?v=w0RPjI0mr-E&t=1209s', 'https://youtu.be/w0RPjI0mr-E?t=1209']) {
    const video = youtubeVideo(url);
    assert.equal(video.id, 'w0RPjI0mr-E');
    assert.equal(video.watchUrl, 'https://www.youtube.com/watch?v=w0RPjI0mr-E&t=1209s');
    assert.equal(video.duration, '30:12');
  }
  assert.equal(youtubeVideo('https://www.youtube.com/embed/w0RPjI0mr-E').start, '');
});

test('a video the site has no record of still links, with nothing invented', () => {
  const video = youtubeVideo('https://www.youtube.com/watch?v=unknown0000');
  assert.deepEqual([video.title, video.duration, video.views, video.published], [undefined, '', '', '']);
});
