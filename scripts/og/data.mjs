/** Source metadata used for the static share cards. */
import fs from 'node:fs';
import { parse } from 'yaml';
import { articleFiles } from '../blog/lib/article-files.mjs';

export function loadArticles() {
  return articleFiles().flatMap(({ id, file }) => {
    const frontmatter = fs.readFileSync(file, 'utf8').split(/^---[ \t]*\r?$/m)[1];
    if (!frontmatter) return [];
    const { title, category, draft, preview } = parse(frontmatter);
    return title && !draft && !preview ? [{ id, title, category }] : [];
  });
}

export function loadLibrary() {
  const sizes = JSON.parse(fs.readFileSync('src/data/hadith/texts-index.json', 'utf8'));
  const texts = JSON.parse(fs.readFileSync('src/data/hadith/library.json', 'utf8')).texts.map((text) => {
    const size = sizes[text.slug];
    if (!size) throw new Error(`${text.slug} is listed in library.json but not imported.`);
    return { slug: text.slug, title: text.title, ar: text.ar, compiler: text.compiler, died: text.died, reports: size.reports, pages: size.pages };
  });
  return { texts, reports: texts.reduce((sum, text) => sum + text.reports, 0) };
}
