import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importProblem, importsOf } from '../../../scripts/blog/lib/post-parts.mjs';

const root = 'src/content/articles';
const folder = `${root}/origins-early-history/21-a-post`;
const from = (target, own = folder) => importProblem(target, own ? `${own}/index.mdx` : `${root}/origins-early-history/20-old.mdx`, own, root);

test('a post in its own folder may use its own files, the data and the text helpers', () => {
  for (const target of ['./Rope.astro', './theme.css', '../../../../lib/blog-text', '../../../../data/quran/quran-verses.json', '../../../../components/article/sources/Bibliography.astro']) {
    assert.equal(from(target), undefined, target);
  }
});

test('it may not use the shared kit, another post, or a folder that only starts with its name', () => {
  assert.match(from('../../../../components/article/text/ClaimBox.astro'), /shared component/);
  assert.match(from('../22-another/Figure.astro'), /another post/);
  assert.match(from('../21-a-post-two/Figure.astro'), /another post/);
});

test('a post that has not moved keeps the kit but still may not borrow from another post', () => {
  assert.equal(from('../../../components/article/text/ClaimBox.astro', null), undefined);
  assert.match(from('./21-a-post/Rope.astro', null), /another post/);
});

test('every way of writing an import is read, and prose is not', () => {
  assert.deepEqual(importsOf(`import A from "./A.astro";\nimport './theme.css';\nimport B, { type C } from './B.astro';\n@import url('./d.css');\nThe import of "this" is clear.`),
    ['./A.astro', './theme.css', './B.astro', './d.css']);
});
