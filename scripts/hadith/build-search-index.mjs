/* Build an independent report-level search index from the identical data and
 * page-address functions used by the reader. No database or remote API required. */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareText } from '../../src/lib/hadith-text.ts';
import { pagesOf } from '../../src/lib/hadith-pages.ts';
import { tokenize, refTerm, fieldOf, termShard, TERM_SHARDS, DOC_CHUNK, NEAR_WORDS } from '../../src/lib/hadith-search-core.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const source=resolve(root,'src/data/hadith');
const out=resolve(root,'public/hadith-search-index');
const library=JSON.parse(readFileSync(resolve(source,'library.json'),'utf8'));
const sizes=JSON.parse(readFileSync(resolve(source,'texts-index.json'),'utf8'));
const texts=library.texts.slice().sort((a,b)=>a.died-b.died);
const hash=createHash('sha256');
for(const f of ['library.json','texts-index.json'])hash.update(readFileSync(resolve(source,f)));
for(const f of ['src/lib/hadith-text.ts','src/lib/hadith-pages.ts','src/lib/hadith-search-core.mjs','src/data/hadith/bukhari-editorial-chapter-titles.json','scripts/hadith/build-search-index.mjs'])hash.update(readFileSync(resolve(root,f)));
for(const t of texts)hash.update(readFileSync(resolve(source,'texts',t.slug+'.json')));
const version=hash.digest('hex').slice(0,20);
const manifestPath=resolve(out,'manifest.json');
const versions = join(out, 'data');
const versionDir = join(versions, version);
try {
  const old = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (old.version === version &&
      readdirSync(join(versionDir, 'terms')).length === TERM_SHARDS + Object.keys(old.isolated).length &&
      readdirSync(join(versionDir, 'docs')).length === Math.ceil(old.records / DOC_CHUNK)) {
    console.log('Hadith search index current: ' + old.records + ' records');
    process.exit(0);
  }
} catch {}
function removeGeneratedDirectory(parent, name) {
  const path = resolve(parent, name);
  if (dirname(path) !== parent) throw Error('Invalid search asset directory: ' + path);
  rmSync(path, {recursive: true, force: true, maxRetries: 5});
}

// The manifest points to a version only after every file in that version is written.
removeGeneratedDirectory(versions, version);
mkdirSync(join(versionDir, 'docs'), {recursive: true});
mkdirSync(join(versionDir, 'terms'));
const terms=new Map(),collections=[],kinds={};let chunk=[],count=0,chunkId=0,reportCount=0;
const writeGzip=(filename,value)=>writeFileSync(filename,gzipSync(JSON.stringify(value),{level:6}));
const flush=()=>{if(chunk.length){writeGzip(resolve(versionDir,'docs',chunkId+'.json.gz'),chunk);chunk=[];chunkId++;}};
for(const [ci,t] of texts.entries()){
 const data=prepareText(JSON.parse(readFileSync(resolve(source,'texts',t.slug+'.json'),'utf8')));
 const start=count, long=sizes[t.slug].words>20000, bySection=new Map();
 if(long)for(const page of pagesOf(data.sections))for(const {section} of page.chapters)bySection.set(section.n,page.n);
 const seen=new Set();let reports=0;
 for(const section of data.sections){
  const pn=long?bySection.get(section.n):0;if(pn===undefined)throw Error('No reader page: '+t.slug+' '+section.n);
  for(const record of section.records){
   if(seen.has(record.anchor))throw Error('Duplicate anchor: '+t.slug+' '+record.anchor);seen.add(record.anchor);
   const id=count++, words=new Map();let offset=0;
   const add=(token,pos)=>{let p=words.get(token);if(!p)words.set(token,p=[]);p.push(pos);};
   for (const part of record.parts) for (const lang of ['ar', 'en']) {
     const tokens = tokenize(part[lang]);
     if (!tokens.length) continue;
     const type = fieldOf(part.type);
     for (const token of tokens) add(token, (offset++) * 4 + type);
     // Exact phrases and proximity windows must stay in one part and language.
     offset += NEAR_WORDS;
   }
   if(record.n){const num=refTerm(record.n);add(num,offset*4+3);const base=tokenize(record.n)[0];if(base&&/^\d+$/.test(base)&&refTerm(base)!==num)add(refTerm(base),offset*4+3);}
   for(const [word,positions] of words){let list=terms.get(word);if(!list)terms.set(word,list=[]);list.push(id,positions.length,...positions);}
   chunk.push([ci,pn,record.anchor,record.label??'',record.vol??'',record.page??'',record.kind,section.title??'',record.parts.map(p=>[p.type,p.ar??'',p.en??''])]);
   kinds[record.kind]=(kinds[record.kind]??0)+1;
   if(record.kind==='report'){reports++;reportCount++;}
   if(chunk.length>=DOC_CHUNK)flush();
  }
 }
 if(reports!==sizes[t.slug].reports)throw Error('Report count mismatch: '+t.slug+' '+reports+' vs '+sizes[t.slug].reports);
 collections.push({slug:t.slug,title:t.title,ar:t.ar,gloss:t.gloss,compiler:t.compiler,died:t.died,category:t.category,first:start,end:count,reports});
 console.log(t.slug,count-start+' records');
}
flush();
const shards=Array.from({length:TERM_SHARDS},()=>Object.create(null));
function encode(flat) {
  const bytes = [];
  let previous = 0, frequency = 0;
  const write = value => {
    while (value >= 128) { bytes.push((value & 127) | 128); value >>>= 7; }
    bytes.push(value);
  };
  for (let i = 0; i < flat.length;) {
    const id = flat[i++], size = flat[i++];
    write(id - previous);
    previous = id;
    write(size);
    let prior = 0;
    for (let j = 0; j < size; j++) {
      const pos = flat[i++];
      write(pos - prior);
      prior = pos;
    }
    frequency++;
  }
  return [frequency, Buffer.from(bytes).toString('base64')];
}
const isolated = Object.create(null);
let isolatedCount = 0;
for (const [token, flat] of terms) {
  const entry = encode(flat);
  // Keep frequent terms from inflating unrelated queries in the same shard.
  if (entry[1].length >= 32 * 1024) {
    const id = isolatedCount++;
    isolated[token] = id;
    writeGzip(join(versionDir, 'terms', 'f-' + id + '.json.gz'), {[token]: entry});
  } else {
    shards[termShard(token)][token] = entry;
  }
}
for(let n=0;n<TERM_SHARDS;n++)writeGzip(resolve(versionDir,'terms',n+'.json.gz'),shards[n]);
const manifest={version,records:count,reports:reportCount,kinds,terms:terms.size,docChunk:DOC_CHUNK,termShards:TERM_SHARDS,isolated,collections,categories:library.categories.map(x=>({id:x.id,title:x.title}))};
writeFileSync(manifestPath+'.tmp',JSON.stringify(manifest));renameSync(manifestPath+'.tmp',manifestPath);
for (const older of readdirSync(versions, {withFileTypes: true})) {
  if (older.isDirectory() && /^[a-f0-9]{20}$/.test(older.name) && older.name !== version) {
    removeGeneratedDirectory(versions, older.name);
  }
}
for (const legacy of ['terms', 'docs']) removeGeneratedDirectory(out, legacy);
console.log('INDEX COMPLETE',JSON.stringify({records:count,reports:reportCount,collections:collections.length,terms:terms.size,chunks:chunkId,isolatedCount,version,kinds}));
