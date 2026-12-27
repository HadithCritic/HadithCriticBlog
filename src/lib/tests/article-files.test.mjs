import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articleFiles, articleId } from '../../../scripts/blog/lib/article-files.mjs';

test('a post keeps one address whether it is a file or a folder', () => {
  const id = 'origins-early-history/21-a-post';
  assert.equal(articleId('origins-early-history/21-a-post.mdx'), id);
  assert.equal(articleId('origins-early-history/21-a-post/index.mdx'), id);
  assert.equal(articleId('origins-early-history\\21-a-post\\index.mdx'), id);
  assert.equal(articleId('origins-early-history/21-index.mdx'), 'origins-early-history/21-index');
});

test('every post on disk has its own id', () => {
  const ids = articleFiles().map((post) => post.id);
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids.filter((id) => !/^[a-z-]+\/\d+-[^/]+$/.test(id)), []);
});
