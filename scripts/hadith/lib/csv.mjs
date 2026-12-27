/**
 * Read a CSV file with quoted fields, doubled quotes and line breaks inside
 * fields (RFC 4180), as one object per row keyed by the header.
 */
export function parseCsv(source) {
  const text = source.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  // Append complete runs instead of building a cons-string for every
  // character. Large bilingual collections otherwise exceed V8's heap.
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') continue;
      field += text.slice(start, i);
      if (text[i + 1] === '"') { field += '"'; i += 1; }
      else quoted = false;
      start = i + 1;
    } else if (char === '"' || char === ',' || char === '\n' || char === '\r') {
      field += text.slice(start, i);
      if (char === '"') quoted = true;
      else if (char === ',') { row.push(field); field = ''; }
      else if (char === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      start = i + 1;
    }
  }
  field += text.slice(start);
  if (quoted) throw new Error('CSV ends inside a quoted field.');
  if (field || row.length) { row.push(field); rows.push(row); }

  const [header, ...body] = rows;
  return body.map((cells, index) => {
    if (cells.length !== header.length) throw new Error(`CSV row ${index + 2} has ${cells.length} fields, not ${header.length}.`);
    return Object.fromEntries(header.map((name, column) => [name, cells[column]]));
  });
}
