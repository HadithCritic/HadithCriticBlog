import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rehypeTableWrap } from '../rehype-table-wrap.mjs';

const el = (tagName, children = [], properties = {}) => ({ type: 'element', tagName, properties, children });
const txt = (value) => ({ type: 'text', value });
const table = (heads, row) => el('table', [
  el('thead', [el('tr', heads.map((h) => el('th', [txt(h)])))]),
  el('tbody', [el('tr', row.map((c) => el('td', [txt(c)])))]),
]);

test('a Markdown table is wrapped like a component table and its cells are labelled', () => {
  const tree = { type: 'root', children: [table(['Source', 'Chain', 'Wording'], ['Aḥmad', 'A > B', 'x'])] };
  rehypeTableWrap()(tree);
  const wrap = tree.children[0];
  assert.deepEqual(wrap.properties.className, ['hc-table', 'hc-table--stack']);
  assert.deepEqual(wrap.children[0].properties.className, ['hc-table__scroll']);
  const cells = wrap.children[0].children[0].children[1].children[0].children;
  assert.deepEqual(cells.map((c) => c.properties.dataLabel), ['Source', 'Chain', 'Wording']);
});

test('a two-column table keeps its table form on a phone', () => {
  const tree = { type: 'root', children: [table(['Term', 'Meaning'], ['a', 'b'])] };
  rehypeTableWrap()(tree);
  assert.deepEqual(tree.children[0].properties.className, ['hc-table']);
});
