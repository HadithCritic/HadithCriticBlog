import { visit, SKIP } from 'unist-util-visit';

/** The text of a hast node, whitespace collapsed. */
function textOf(node) {
  if (node.type === 'text') return node.value;
  return (node.children ?? []).map(textOf).join('');
}

const clean = (text) => text.replace(/\s+/g, ' ').trim();

/**
 * Rehype plugin that sets a Markdown table the way SourceComparisonTable sets
 * a component table, so every table on a blog page has one form: a
 * `.hc-table` wrapper with a focusable scroll region, and the column names
 * copied onto the body cells as `data-label`. A table of three or more
 * columns is marked `.hc-table--stack`, which becomes a list of entries on a
 * phone (src/styles/article-plates.css, "Tables").
 */
export function rehypeTableWrap() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'table') return;
      if (!parent || typeof index !== 'number') return;

      const labels = [];
      visit(node, 'element', (cell) => {
        if (cell.tagName === 'th') labels.push(clean(textOf(cell)));
      });

      visit(node, 'element', (section) => {
        if (section.tagName !== 'tbody') return;
        for (const row of section.children.filter((child) => child.tagName === 'tr')) {
          let n = 0;
          for (const cell of row.children.filter((child) => child.tagName === 'td')) {
            const label = labels[n++];
            if (label) cell.properties = { ...cell.properties, dataLabel: label };
          }
        }
        return SKIP;
      });

      const scroll = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['hc-table__scroll'], tabIndex: 0, role: 'region', ariaLabel: 'Table' },
        children: [node],
      };
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['hc-table', ...(labels.length >= 3 ? ['hc-table--stack'] : [])] },
        children: [scroll],
      };
      return [SKIP, index + 1];
    });
  };
}
