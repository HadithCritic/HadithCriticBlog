/** Verify all generated destination images, cache revisions and built metadata.
 * Run after build:og and optionally after npm run build:e2e with --built.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { parse } from 'parse5';
import { DESTINATION_CARDS } from '../../src/lib/og-cards.ts';

const built = process.argv.includes('--built');
const routes = Object.entries(DESTINATION_CARDS);
const assets = fs.readdirSync('public/og', { recursive: true })
  .filter(file => file.endsWith('.jpg')).map(file => file.replaceAll('\\', '/'));
const seen = new Set();

function metadata(node, result = new Map()) {
  if (node.nodeName === 'meta') {
    const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
    if ((attrs.property || attrs.name) && attrs.content !== undefined)
      result.set(attrs.property || attrs.name, attrs.content);
  }
  for (const child of node.childNodes ?? []) metadata(child, result);
  return result;
}

for (const [route, card] of routes) {
  const url = new URL(card, 'https://hadithcriticblog.com');
  const asset = decodeURI(url.pathname).replace(/^\/og\//, '');
  assert(!seen.has(asset), `Duplicate preview: ${route}`);
  seen.add(asset);
  const bytes = fs.readFileSync(path.join('public/og', asset));
  const image = await sharp(bytes).metadata();
  assert.deepEqual([image.width, image.height, image.format], [1200, 630, 'jpeg'], route);
  assert.equal(url.searchParams.get('v'), createHash('sha256').update(bytes).digest('hex').slice(0, 12), route);
  if (!built) continue;
  const html = path.join('dist/client', route, 'index.html');
  const meta = metadata(parse(fs.readFileSync(html, 'utf8')));
  const share = new URL(meta.get('og:image'));
  assert.equal(share.pathname + share.search, url.pathname + url.search, route);
  assert.equal(meta.get('twitter:image'), share.href, route);
  assert.equal(meta.get('og:image:type'), 'image/jpeg', route);
  assert.equal(meta.get('og:image:width'), '1200', route);
  assert.equal(meta.get('og:image:height'), '630', route);
  assert(meta.get('og:image:alt')?.trim(), `Missing alt text: ${route}`);
  assert.deepEqual(fs.readFileSync(path.join('dist/client/og', asset)), bytes, route);
}
assert.deepEqual([...seen].sort(), assets.sort(), 'Orphan or missing JPEG');
console.log(`Verified ${routes.length} unique JPEGs, sizes and content revisions${built ? ', built routes and matching social metadata' : ''}.`);
