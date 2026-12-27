import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tokenize,refTerm,termShard,unpackPosting,searchPostings} from '../hadith-search-core.mjs';
test('Arabic and transliterated English search fold only searchable forms',()=>{
 assert.deepEqual(tokenize('\u062e\u064f\u0630\u064f\u0648\u0627 \u0627\u0644\u0652\u0642\u064f\u0631\u0652\u0622\u0646\u064e'),tokenize('\u062e\u0630\u0648\u0627 \u0627\u0644\u0642\u0631\u0627\u0646'));
 assert.deepEqual(tokenize('Hish\u0101m ibn \u02bfUrwa'),['hisham','ibn','urwa']);
 assert.equal(refTerm('No. 4623'),'@ref:4623');assert.equal(refTerm('\u0664\u0666\u0662\u0663'),'@ref:4623');assert.equal(termShard('hadith'),termShard('hadith'));
});
test('packed postings preserve IDs, positions and fields',()=>{
 const data=Buffer.from([0,2,1,4,3,1,6]).toString('base64');const map=unpackPosting(data);
 assert.deepEqual([...map],[[0,[1,5]],[3,[6]]]);
});
test('phrase mode enforces adjacency and field while all-words matches across parts',()=>{
 const a=new Map([[0,[1]],[1,[1]],[2,[2]],[3,[1]]]);const b=new Map([[0,[5]],[1,[13]],[2,[6]],[3,[6]]]);const lookup=new Map([['a',a],['b',b]]);
 assert.deepEqual(searchPostings(['a','b'],lookup,{mode:'phrase'}).map(x=>x.id),[0,2]);
 assert.deepEqual(searchPostings(['a','b'],lookup,{mode:'phrase',field:1}).map(x=>x.id),[0]);
 assert.equal(searchPostings(['a','b'],lookup,{mode:'all'}).length,4);
 assert.deepEqual(searchPostings(['a','b'],lookup,{allowed:id=>id===3}).map(x=>x.id),[3]);
});
