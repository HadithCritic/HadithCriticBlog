// Fails when a post borrows from another post, or a post in its own folder
// goes back to the shared kit. See scripts/blog/lib/post-parts.mjs.
import { ARTICLES_ROOT, articleFiles } from './lib/article-files.mjs';
import { postProblems } from './lib/post-parts.mjs';

const articles = articleFiles();
const problems = postProblems(articles, ARTICLES_ROOT);
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s). A post in its own folder draws its own figures.`);
  process.exit(1);
}
const own = articles.filter(({ file }) => /[\\/]index\.mdx?$/.test(file)).length;
console.log(`Posts keep to their own parts. ${own} of ${articles.length} have their own folder.`);
