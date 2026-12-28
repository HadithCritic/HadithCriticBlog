/* Shared static-index format and bilingual word normalization. */
export const TERM_SHARDS = 1024;
export const DOC_CHUNK = 64;
export const NEAR_WORDS = 18;
export const FIELD = {matn: 1, isnad: 2, other: 3};
export const fieldOf = type => type === 'matn' ? FIELD.matn : type === 'isnad' ? FIELD.isnad : FIELD.other;
const commonWords = new Set('a an and as at b by for from in ibn into is it of on or that the to was who with بن ابن عن في من قال'.split(' '));
export function normalizeText(value) {
  return String(value ?? '').normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu, '').replace(/[\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'')
    .replace(/[\u0622\u0623\u0625\u0671]/g,'\u0627').replace(/\u0649/g,'\u064a')
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g,c=>String(c.charCodeAt(0)%16))
    .replace(/[\u02bf\u02be]/g, '')
    .replace(/(?<=\p{Script=Latin})['\u02bc\u2018\u2019](?=\p{Script=Latin})/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
export const tokenize = value => normalizeText(value).split(/\s+/).filter(Boolean);
export function contentTerms(tokens) {
  const words = [...new Set(tokens)];
  const important = words.filter(word => !commonWords.has(word));
  return important.length ? important : words;
}
export const refTerm = value => '@ref:' + normalizeText(value).replace(/^(?:no|number)\s+/, '').replace(/\s+/g,'');
export function termShard(term) { let hash=2166136261;for(const c of term)hash=Math.imul(hash^c.codePointAt(0),16777619);return (hash>>>0)%TERM_SHARDS; }
export const termFile = (term, isolated) => Object.hasOwn(isolated, term)
  ? 'terms/f-' + isolated[term] + '.json.gz'
  : 'terms/' + termShard(term) + '.json.gz';
export const partName = (type) => type === 'isnad' ? 'Chain (isnād)' : type === 'matn' ? 'Wording (matn)' : type === 'remark' ? 'Compiler commentary' : 'Undivided text';
/* Posting entries: delta document ID, number of positions, delta positions. Positions
   encode a word offset in the top bits and field in the bottom two. */
export function unpackPosting(encoded, candidates) {
  const bytes = atob(encoded), out = new Map();
  let at = 0, doc = 0;
  function read() {
    let value = 0, shift = 0, byte;
    do {
      if (at >= bytes.length) throw Error('Truncated search index');
      byte = bytes.charCodeAt(at++);
      value |= (byte & 127) << shift;
      shift += 7;
    } while (byte & 128);
    return value >>> 0;
  }
  while (at < bytes.length) {
    doc += read();
    const count = read();
    if (candidates && !candidates.has(doc)) {
      for (let i = 0; i < count; i++) read();
      continue;
    }
    const positions = [];
    let pos = 0;
    for (let i = 0; i < count; i++) {
      pos += read();
      positions.push(pos);
    }
    out.set(doc, positions);
  }
  return out;
}
export function decodeTerms(entries) {
  const lookup = new Map(), frequencies = new Map();
  if (entries.some(([, value]) => !value)) return {lookup, frequencies};
  entries.sort((a, b) => a[1][0] - b[1][0]);
  let candidates;
  for (const [term, [frequency, encoded]] of entries) {
    frequencies.set(term, frequency);
    candidates = unpackPosting(encoded, candidates);
    lookup.set(term, candidates);
    if (!candidates.size) break;
  }
  return {lookup, frequencies};
}

function exactField(lists) {
  const pivot = lists.reduce((best, list, i) => list.length < lists[best].length ? i : best, 0);
  let field = 0;
  for (const pos of lists[pivot]) {
    const start = pos - pivot * 4;
    if (!lists.every((list, i) => i === pivot || list.includes(start + i * 4))) continue;
    field = pos & 3;
    if (field === FIELD.matn) break;
  }
  return field;
}

export function tightestWindow(lists) {
  const events = lists.flatMap((positions, index) => positions.map(pos => [pos, index]));
  events.sort((a, b) => a[0] - b[0]);
  const counts = new Array(lists.length).fill(0);
  let first = 0, missing = lists.length, best;
  for (const [end, index] of events) {
    if (!counts[index]++) missing--;
    while (!missing) {
      const [start, lead] = events[first++];
      if (!best || end - start < best[1] - best[0]) best = [start, end];
      if (!--counts[lead]) missing++;
    }
  }
  return best;
}

export function searchPostings(tokens, lookup, {
  mode = 'all', field = 0, allowed = () => true, frequencies, records,
} = {}) {
  const words = [...new Set(tokens)];
  if (!words.length || words.some(word => !lookup.get(word)?.size)) return [];
  const candidates = words.map(word => lookup.get(word)).sort((a, b) => a.size - b.size)[0];
  const important = contentTerms(words);
  const rarity = important.map(word => Math.log1p((records ?? 1) / (frequencies?.get(word) ?? lookup.get(word).size)));
  const results = [];
  for (const id of candidates.keys()) {
    if (!allowed(id)) continue;
    const positions = new Map(words.map(word => {
      const hits = lookup.get(word).get(id);
      return [word, field ? hits?.filter(pos => (pos & 3) === field) : hits];
    }));
    if (words.some(word => !positions.get(word)?.length)) continue;

    const exact = tokens.length > 1 ? exactField(tokens.map(word => positions.get(word))) : 0;
    if (mode === 'phrase' && tokens.length > 1 && !exact) continue;

    let tier = exact === FIELD.matn ? 4 : exact ? 3 : 0;
    let distance = 0;
    if (!exact && important.length > 1) {
      for (const candidateField of field ? [field] : [FIELD.matn, FIELD.isnad, FIELD.other]) {
        const lists = important.map(word => positions.get(word).filter(pos => (pos & 3) === candidateField));
        if (lists.some(list => !list.length)) continue;
        const window = tightestWindow(lists);
        if (window && window[1] - window[0] <= NEAR_WORDS * 4) {
          const candidateTier = candidateField === FIELD.matn ? 2 : 1;
          const width = window[1] - window[0];
          if (candidateTier > tier || (candidateTier === tier && width < distance)) {
            tier = candidateTier;
            distance = width;
          }
        }
      }
    }

    const score = mode === 'number' ? 0 : important.reduce((sum, word, i) => {
      const hits = positions.get(word);
      const weight = hits.some(pos => (pos & 3) === FIELD.matn) ? 1.5 : 1;
      return sum + rarity[i] * weight * Math.log1p(Math.min(3, hits.length));
    }, 0);
    results.push({id, tier, distance, score});
  }
  return results.sort((a,b) => b.tier-a.tier || a.distance-b.distance || b.score-a.score || a.id-b.id);
}
