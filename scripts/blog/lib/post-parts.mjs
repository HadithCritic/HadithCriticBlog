/**
 * The rule that keeps posts apart: a post in its own folder draws its own
 * figures. It may use the shared frame's parts, the site's data and its text
 * helpers, but not another post's files and not the old shared kit.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** What a post's files may import from outside the post's own folder. */
const SHARED = [
  'src/lib/',
  'src/data/',
  'src/components/article/shell/FurtherReading.astro',
  'src/components/article/sources/ArticleLink.astro',
  'src/components/article/sources/Bibliography.astro'
];

const IMPORT = /(?:^|\n)\s*(?:import|export)\s+(?:[^'"\n;]*?\sfrom\s+)?['"]([^'"]+)['"]|@import\s+(?:url\()?['"]([^'"]+)['"]/g;

const posix = (file) => file.replace(/\\/g, '/');

/** Every file named in a source file's import statements. */
export function importsOf(source) {
  return [...source.matchAll(IMPORT)].map((match) => match[1] ?? match[2]);
}

/** What is wrong with one import, or nothing. `folder` is the post's own, or null for a single-file post. */
export function importProblem(target, file, folder, articlesRoot) {
  if (!target.startsWith('.')) return folder ? `imports the package "${target}"` : undefined;
  const resolved = posix(path.posix.join(path.posix.dirname(posix(file)), target));
  if (folder && resolved.startsWith(`${folder}/`)) return undefined;
  if (resolved.startsWith(`${articlesRoot}/`)) return `imports from another post: ${resolved}`;
  if (folder && !SHARED.some((shared) => resolved.startsWith(shared))) return `imports a shared component: ${resolved}`;
  return undefined;
}

/** Every broken rule under the articles folder, as "file: problem". */
export function postProblems(articles, articlesRoot) {
  return articles.flatMap(({ file }) => {
    const post = posix(file);
    const folder = path.posix.basename(post).startsWith('index.') ? path.posix.dirname(post) : null;
    const files = folder
      ? readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && /\.(mdx?|astro|ts|css)$/.test(entry.name))
        .map((entry) => posix(path.join(entry.parentPath, entry.name)))
      : [post];
    const problems = files.flatMap((each) => importsOf(readFileSync(each, 'utf8'))
      .map((target) => importProblem(target, each, folder, articlesRoot))
      .filter(Boolean)
      .map((problem) => `${each}: ${problem}`));
    return folder && !existsSync(`${folder}/theme.css`) ? [...problems, `${folder}: has no theme.css`] : problems;
  });
}
