/* Shared static-index format and bilingual word normalization. */
export const TERM_SHARDS = 256;
export const DOC_CHUNK = 96;
export const FIELD = {matn: 1, isnad: 2, other: 3};
export const fieldOf = type => type === 'matn' ? FIELD.matn : type === 'isnad' ? FIELD.isnad : FIELD.other;
export function normalizeText(value) {
  return String(value ?? '').normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu, '').replace(/[\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'')
    .replace(/[\u0622\u0623\u0625\u0671]/g,'\u0627').replace(/\u0649/g,'\u064a')
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g,c=>String(c.charCodeAt(0)%16))
    .replace(/[\u02bf\u02be]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
export const tokenize = value => normalizeText(value).split(/\s+/).filter(Boolean);
export const refTerm = value => '@ref:' + normalizeText(value).replace(/^(?:no|number)\s+/, '').replace(/\s+/g,'');
export function termShard(term) { let hash=2166136261;for(const c of term)hash=Math.imul(hash^c.codePointAt(0),16777619);return (hash>>>0)%TERM_SHARDS; }
export const partName = (type) => type === 'isnad' ? 'Chain (isnād)' : type === 'matn' ? 'Wording (matn)' : type === 'remark' ? 'Compiler commentary' : 'Undivided text';
/* Posting entries: delta document ID, number of positions, delta positions. Positions
   encode a word offset in the top bits and field in the bottom two. */
export function unpackPosting(encoded) {
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));let at=0,doc=0;const out=new Map();
  const read=()=>{let n=0,shift=0,b;do {if(at>=bytes.length)throw Error('Truncated search index');b=bytes[at++];n|=(b&127)<<shift;shift+=7;}while(b&128);return n>>>0;};
  while(at<bytes.length){doc+=read();const count=read(),positions=[];let pos=0;for(let i=0;i<count;i++){pos+=read();positions.push(pos);}out.set(doc,positions);}
  return out;
}
export function phraseMatches(postings, id, field) {
  if(!postings.length)return false;
  const first=postings[0].get(id)??[];
  const rest=postings.slice(1).map(p=>new Set(p.get(id)??[]));
  return first.some(pos=>(!field||(pos&3)===field)&&rest.every((p,i)=>p.has(pos+(i+1)*4)));
}
export function searchPostings(tokens,lookup,{mode='all',field=0,allowed=()=>true}={}){
  const lists=tokens.map(token=>lookup.get(token)??new Map());
  if(!lists.length||lists.some(list=>!list.size))return [];
  const unique=[...new Set(lists)].sort((a,b)=>a.size-b.size);const results=[];
  for(const [id,positions] of unique[0]){
    if(!allowed(id))continue;
    let score=0,valid=true;
    for(const list of unique){const pos=list.get(id)?.filter(p=>!field||(p&3)===field);if(!pos?.length){valid=false;break;}score+=Math.min(6,pos.filter(p=>(p&3)===1).length)*3+Math.min(5,pos.length);}
    if(!valid)continue;
    const phrase=tokens.length>1&&phraseMatches(lists,id,field);
    if(mode==='phrase'&&tokens.length>1&&!phrase)continue;
    results.push({id,score:score+(phrase?22:0)});
  }
  return results.sort((a,b)=>b.score-a.score||a.id-b.id);
}
