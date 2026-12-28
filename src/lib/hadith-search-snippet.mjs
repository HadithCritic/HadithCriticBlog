import { contentTerms, fieldOf, FIELD, NEAR_WORDS, tightestWindow, tokenize } from './hadith-search-core.mjs';

function textEvidence(text, tokens, important) {
  if (!text || !tokens.length) return {exact: false, coverage: 0, width: 0, marks: []};
  const spans = [];
  for (const word of text.matchAll(/[\p{L}\p{N}\p{M}\u0640\u02bf\u02be\u02bc'\u2018\u2019\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/gu)) {
    for (const term of tokenize(word[0])) spans.push({term, start: word.index, end: word.index + word[0].length});
  }
  const positions = new Map(important.map(term => [term, []]));
  for (const [index, span] of spans.entries()) {
    positions.get(span.term)?.push(index);
    if (tokens.length > 1 && span.term === tokens[0] && tokens.every((term, i) => spans[index + i]?.term === term)) {
      return {exact: true, coverage: important.length, width: tokens.length - 1, marks: [[span.start, spans[index + tokens.length - 1].end]]};
    }
  }
  const found = [...positions.values()].filter(list => list.length);
  if (!found.length) return {exact: false, coverage: 0, width: 0, marks: []};

  const [first, last] = tightestWindow(found);
  const window = last - first <= NEAR_WORDS ? [first, last] : [first, first];
  const evidence = spans.slice(window[0], window[1] + 1).filter(span => positions.has(span.term));
  return {
    exact: false, coverage: new Set(evidence.map(span => span.term)).size, width: window[1] - window[0],
    marks: evidence.map(({start, end}) => [start, end]),
  };
}

function clip(text, marks, fallback = 0, size = 360) {
  if (!text || text.length <= size) return {text, marks};
  const anchor = marks[0]?.[0] ?? Math.floor(fallback * text.length);
  const width = Math.max(size, (marks.at(-1)?.[1] ?? anchor) - anchor + 80);
  let start = Math.max(0, anchor - Math.floor(width * .30));
  let end = Math.min(text.length, Math.max(start + width, marks.at(-1)?.[1] ?? 0));
  if (start && !/\s/.test(text[start - 1])) {
    const boundary = text.slice(start, anchor).search(/\s/u);
    if (boundary !== -1) start += boundary + 1;
  }
  if (end < text.length && !/\s/.test(text[end])) {
    const boundary = text.slice(end).search(/\s/u);
    if (boundary !== -1) end += boundary;
  }
  const prefix = start ? '… ' : '';
  return {
    text: prefix + text.slice(start, end) + (end < text.length ? ' …' : ''),
    marks: marks.map(([from, to]) => [from - start + prefix.length, to - start + prefix.length]),
  };
}

export function resultSnippet(parts, tokens, scope = 0) {
  const important = contentTerms(tokens);
  let best;
  for (const [type, ar, en] of parts) {
    const field = fieldOf(type);
    if (scope && field !== scope) continue;
    const evidence = [ar, en].map(text => textEvidence(text, tokens, important));
    for (const [language, hit] of evidence.entries()) {
      const rank = [Number(hit.exact), hit.coverage, -hit.width, Number(field === FIELD.matn), Number(type === 'text')];
      const difference = best && rank.map((value, i) => value - best.rank[i]).find(value => value !== 0);
      if (!best || difference > 0) best = {type, ar, en, evidence, language, rank};
    }
  }
  if (!best) return {type: 'text', ar: clip(''), en: clip('')};
  const {type, ar, en, evidence, language} = best;
  const reference = (evidence[language].marks[0]?.[0] ?? 0) / ([ar, en][language].length || 1);
  return {type, ar: clip(ar, evidence[0].marks, reference), en: clip(en, evidence[1].marks, reference)};
}
