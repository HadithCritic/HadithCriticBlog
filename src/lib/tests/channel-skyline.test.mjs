/** The YouTube channel's skyline: widths fill the figure, heights keep the order of views. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { channelSkyline } from '../channel-skyline.ts';

const video = (iso, seconds, views) => ({ iso, seconds, views });
const videos = [video('2025-02-01', 60, 100), video('2024-01-05', 3600, 10000), video('2025-06-01', 1800, 2500), video('2026-01-10', 600, 400)];

test('bars stand oldest first and fill the width', () => {
  const { bars } = channelSkyline(videos);
  assert.deepEqual(bars.map((bar) => bar.video.iso), ['2024-01-05', '2025-02-01', '2025-06-01', '2026-01-10']);
  assert.ok(Math.abs(bars.reduce((sum, bar) => sum + bar.width, 0) - 100) < 1e-9);
});

test('a longer video is wider, a more watched one taller, and the most watched fills the height', () => {
  const { bars } = channelSkyline(videos);
  const by = (key, measure) => [...bars].sort((a, b) => a.video[key] - b.video[key]).map((bar) => bar[measure]);
  for (const list of [by('seconds', 'width'), by('views', 'height')]) {
    assert.deepEqual(list, [...list].sort((a, b) => a - b));
  }
  assert.equal(Math.max(...bars.map((bar) => bar.height)), 100);
});

test('each year is marked once, at its first video', () => {
  const { bars, years } = channelSkyline(videos);
  assert.deepEqual(years.map((mark) => mark.year), ['2024', '2025', '2026']);
  assert.equal(years[0].start, 0);
  assert.ok(Math.abs(years[1].start - bars[0].width) < 1e-9);
});

test('a video nobody has watched still has a bar, and the input is left in its order', () => {
  const list = [video('2025-01-01', 60, 0), video('2024-01-01', 60, 0)];
  const { bars } = channelSkyline(list);
  assert.ok(bars.every((bar) => bar.height > 0 && bar.width === 50));
  assert.equal(list[0].iso, '2025-01-01');
});
