/** Source-guided display recovery for flat (non-ordered) bilingual CSVs.
 * Keep each language in its own original order instead of throwing away
 * both languages' valid boundaries when their translations divide differently.
 */
import { clean, cutText } from './segments.mjs';
const chainFields = ['isnad','secondary_isnad','tertiary_isnad'];
const normalize = text => clean(text).replace(/\s+/gu, ' ').trim();
const plain = text => normalize(text).normalize('NFKD').replace(/\p{M}/gu,'')
  .replace(/[ʿʾ'‘’\u0060]/gu,'').toLowerCase().replace(/\b(?:ibn|bin)\b/g,'b')
  .replace(/[^\p{L}\p{N}]/gu,'');
function similarity(a,b) {
  a=plain(a); b=plain(b);
  if (!a || !b) return 0;
  if (a===b) return 1;
  const max=Math.max(a.length,b.length);
  if (Math.min(a.length,b.length)<0.76*max || max>1600) return 0;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++) next[j]=Math.min(prev[j]+1,next[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=next;
  }
  return 1-prev[b.length]/max;
}
function recoverSide(row,lang,opposite) {
  const cut=cutText(row,lang,{keepNumber:true});
  if (normalize(cut.parts.map(p=>p.text).join(' '))!==normalize(cut.text)) return null;
  const parts=cut.parts.map(p=>({...p}));
  const uncertain=[];
  for(const column of chainFields) {
    if(!clean(row[column+'_'+lang])||parts.some(p=>p.column===column))continue;
    if(!opposite.parts.some(p=>p.column===column&&p.type==='isnad')){uncertain.push(column);continue;}
    // A differently transliterated chain can be left entirely unclaimed in one
    // language. Only relabel an isolated span when its reviewed counterpart is
    // recognized in the other language and the wording strongly matches.
    const candidates=parts.filter(p=>p.type==='text').map(p=>({p,score:similarity(p.text,row[column+'_'+lang])})).sort((a,b)=>b.score-a.score);
    if(candidates[0]?.score>=0.83 && (!candidates[1]||candidates[0].score-candidates[1].score>=0.12)){
      candidates[0].p.type='isnad';candidates[0].p.column=column;
    } else uncertain.push(column);
  }
  return {parts,uncertain};
}
/* Alignment is for the storage array only: the reader prints the ordered
 * nonempty pieces of each language separately. A one-sided piece is not a
 * missing translation; the other side can have a different segmentation. */
export function alignParts(ar,en) {
  const key=p=>p.type==='compiler'?'remark':p.type;
  const n=ar.length,m=en.length,dp=Array.from({length:n+1},()=>Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=key(ar[i])===key(en[j])?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
  const out=[];let i=0,j=0;
  while(i<n||j<m){
    if(i<n&&j<m&&key(ar[i])===key(en[j])) {out.push({type:key(ar[i]),ar:ar[i++].text,en:en[j++].text});}
    else if(i<n&&(j===m||dp[i+1][j]>=dp[i][j+1]))out.push({type:key(ar[i]),ar:ar[i++].text,en:''});
    else out.push({type:key(en[j]),ar:'',en:en[j++].text});
  }
  return out;
}
export function recoverFlatParts(row, fallback) {
  if(!chainFields.some(c=>clean(row[c+'_ar'])&&clean(row[c+'_en'])))return null;
  const ca=cutText(row,'ar',{keepNumber:true}),ce=cutText(row,'en',{keepNumber:true});
  const a=recoverSide(row,'ar',ce),e=recoverSide(row,'en',ca);
  if(!a||!e||![...a.parts,...e.parts].some(p=>p.type==='isnad'))return null;
  const parts=alignParts(a.parts,e.parts);
  return {parts:[...parts,...fallback.parts.slice(1)],whole:false,independent:true,uncertain:{ar:a.uncertain,en:e.uncertain}};
}
