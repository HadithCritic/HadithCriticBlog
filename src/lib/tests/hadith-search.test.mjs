import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tokenize,refTerm,termShard,unpackPosting,decodeTerms,searchPostings,NEAR_WORDS} from '../hadith-search-core.mjs';
import {resultSnippet} from '../hadith-search-snippet.mjs';
import {collectionAliases, relatedQueries, spellingSuggestions} from '../hadith-search-suggestions.mjs';
test('Arabic and transliterated English search fold only searchable forms',()=>{
 assert.deepEqual(tokenize('\u062e\u064f\u0630\u064f\u0648\u0627 \u0627\u0644\u0652\u0642\u064f\u0631\u0652\u0622\u0646\u064e'),tokenize('\u062e\u0630\u0648\u0627 \u0627\u0644\u0642\u0631\u0627\u0646'));
 assert.deepEqual(tokenize('Hish\u0101m ibn \u02bfUrwa'),['hisham','ibn','urwa']);
 for (const form of ["Qur'an", 'Qur’an', 'Qurʾān', 'Qurʼan']) assert.deepEqual(tokenize(form), ['quran']);
 assert.equal(refTerm('No. 4623'),'@ref:4623');assert.equal(refTerm('\u0664\u0666\u0662\u0663'),'@ref:4623');assert.equal(termShard('hadith'),termShard('hadith'));
});
test('packed postings preserve IDs, positions and fields',()=>{
 const data=Buffer.from([0,2,1,4,3,1,6]).toString('base64');const map=unpackPosting(data);
 assert.deepEqual([...map],[[0,[1,5]],[3,[6]]]);
 assert.deepEqual([...unpackPosting(data,new Set([3]))],[[3,[6]]]);
 const {lookup, frequencies} = decodeTerms([['first',[2,data]], ['second',[1,'AwEG']]]);
 assert.equal(frequencies.get('first'), 2);
 assert.deepEqual([...lookup.get('first').keys()], [3]);
});
test('phrase mode enforces adjacency and field while all-words matches across parts',()=>{
 const a=new Map([[0,[1]],[1,[1]],[2,[2]],[3,[1]]]);const b=new Map([[0,[5]],[1,[13]],[2,[6]],[3,[6]]]);const lookup=new Map([['a',a],['b',b]]);
 assert.deepEqual(searchPostings(['a','b'],lookup,{mode:'phrase'}).map(x=>x.id),[0,2]);
 assert.deepEqual(searchPostings(['a','b'],lookup,{mode:'phrase',field:1}).map(x=>x.id),[0]);
 assert.equal(searchPostings(['a','b'],lookup,{mode:'all'}).length,4);
 assert.deepEqual(searchPostings(['a','b'],lookup,{allowed:id=>id===3}).map(x=>x.id),[3]);
});

test('relevance puts exact matn first, then nearby words, then scattered mentions', () => {
  const distant = (NEAR_WORDS + 1) * 4 + 1;
  const lookup = new Map([
    ['take', new Map([[0,[1]],[1,[1]],[2,[1]],[3,[2]],[4,[1]]])],
    ['the', new Map([[0,[5,9,13,17,21]],[1,[5]],[2,[13]],[3,[6]],[4,[5]]])],
    ['quran', new Map([[0,[distant]],[1,[9]],[2,[17]],[3,[10]],[4,[distant+4]]])],
  ]);
  const results = searchPostings(['take','the','quran'],lookup,{records:200});
  assert.deepEqual(results.map(r => r.id), [1,3,2,0,4]);
  assert.equal(results.at(-2).score, results.at(-1).score);
  assert.deepEqual(searchPostings(['take','the','quran'],lookup,{mode:'phrase',field:1}).map(r=>r.id),[1]);
});

test('late exact phrases and proximity evidence determine the excerpt and highlights', () => {
  const lead = 'The Companion said, O plague, take me! ' + 'The transmission continues here. '.repeat(35);
  const snippet = resultSnippet([
    ['isnad', '', 'Take a report'],
    ['matn', '', lead + 'A people who take the Qurʾān as musical pipes.'],
  ], ['take','the','quran']);
  assert.equal(snippet.type, 'matn');
  assert.doesNotMatch(snippet.en.text, /take me/);
  assert.deepEqual(snippet.en.marks.map(([start,end]) => snippet.en.text.slice(start,end)), ['take the Qurʾān']);

  const nearby = resultSnippet([['matn', '', 'Take me. ' + lead + 'He will take from those who know the Quran.']], ['take','quran']);
  assert.match(nearby.en.text, /take from those/);
  assert.deepEqual(nearby.en.marks.map(([start,end]) => nearby.en.text.slice(start,end)), ['take', 'Quran']);
});

test('aliases and spelling suggestions are explicit and conservative', () => {
  assert.ok(relatedQueries('Ibn Masud').includes('Ibn Umm ʿAbd'));
  assert.ok(collectionAliases('sahih-al-bukhari').includes('صحيح البخاري'));
  assert.deepEqual(spellingSuggestions('Qruan'), ['quran']);
  assert.deepEqual(spellingSuggestions('القران'), []);
});
