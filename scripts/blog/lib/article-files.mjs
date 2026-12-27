/**
 * The posts on disk and the address each one is served at.
 *
 * A post is either one file, `<category>/<slug>.mdx`, or a folder holding its
 * text, colors and components, `<category>/<slug>/index.mdx`. Astro drops the
 * trailing `/index`, so both are served at `/blogs/<category>/<slug>/`, and
 * every script that needs a post's id has to read it the same way.
 */
import { readdirSync } from 'node:fs';
import path from 'node:path';

export const ARTICLES_ROOT = 'src/content/articles';

/** "<category>/<slug>" for a path relative to the articles folder. */
export function articleId(relativePath) {
  return relativePath.replace(/\\/g, '/').replace(/\.mdx?$/, '').replace(/\/index$/, '');
}

/** Every post as `{ id, file }`, sorted by id. */
export function articleFiles(root = ARTICLES_ROOT) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.mdx?$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .map((file) => ({ id: articleId(path.relative(root, file)), file }))
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
}
