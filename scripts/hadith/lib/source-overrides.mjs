/** Small, source-adjudicated exceptions to flat CSV import. Master files
 * are read only. Each manually split language must reconstruct its source.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { alignParts } from './flat-recovery.mjs';
import { clean } from './segments.mjs';
const compact = text => (text ?? '').replace(/\s+/gu,'');
const normalized = text => clean(text).replace(/\s+/gu,' ').trim();
const MISSING_MAJAH = new Set([2198,2281,2286,2292,2770,2772,2781,2811,2820,2821,2839,2840,2841,2843,2844,2846,2862,2863,2874].map(n=>'ibn-majah-'+n));
const CORRUPTED_MAJAH = 'ibn-majah-1192';
const CORRUPTION = 'Ibn Majah said: Humayd was Waki’s paternal cousin.';
const TYPES = new Set(['isnad','matn','remark','text']);
// The finalized source may already contain the repaired full text. Accept it
// only with an exact source-level ordered partition, never by guessing from a
// rendered web page or treating a partial chain as the complete translation.
function canonicalPartition(row) {
  if (!row.ordered_reading_segments_json) return false;
  const parts=JSON.parse(row.ordered_reading_segments_json);
  if (!Array.isArray(parts)||!parts.length) return false;
  return ['ar','en'].every(lang=>parts.filter(p=>!p['scope_'+lang]).map(p=>p[lang]).join('')===row['full_text_'+lang]);
}
function prepareRow(row, slug) {
  if(slug!=='sunan-ibn-majah')return row;
  if(MISSING_MAJAH.has(row.id)) {
    if (canonicalPartition(row) && normalized(row.full_text_en).startsWith(normalized(row.isnad_en)+' ') && clean(row.isnad_en) && clean(row.matn_en)) return row;
    if(!clean(row.isnad_en)||!clean(row.matn_en)||normalized(row.full_text_en).includes(normalized(row.isnad_en))) {
      throw new Error('Missing-chain source guard failed: '+row.id);
    }
    return {...row,full_text_en:clean(row.isnad_en)+' '+clean(row.full_text_en)};
  }
  if(row.id===CORRUPTED_MAJAH){
    const count=row.full_text_en.split(CORRUPTION).length-1;
    if (canonicalPartition(row) && normalized(row.full_text_en)===normalized([row.isnad_en,row.matn_en,row.compiler_commentary_en].map(clean).join(' '))) return row;
    if(count!==312||!clean(row.isnad_en)||!clean(row.matn_en)||!clean(row.compiler_commentary_en))throw new Error('Corruption source guard failed: '+row.id);
    return {...row,full_text_en:[row.isnad_en,row.matn_en,row.compiler_commentary_en].map(clean).join(' ')};
  }
  return row;
}
export function prepareFlatSources(original, text, directory = 'scripts/hadith/overrides') {
  if(!text.recoverChains)return { rows:original, manual:undefined };
  const map=new Map(original.map(row=>[row.id,row]));
  const rows=original.map(row=>prepareRow(row,text.slug));
  const manual=new Map();
  const files=existsSync(directory)?readdirSync(directory).filter(f=>f===text.slug+'.json'||(f.startsWith(text.slug+'-')&&f.endsWith('.json'))):[];
  for(const file of files)for(const [id,override] of Object.entries(JSON.parse(readFileSync(path.join(directory,file),'utf8')))){
    if(manual.has(id))throw new Error('Duplicate source override '+id);
    const source=map.get(id);
    if(!source)throw new Error('Unknown override source '+id);
    const sides={};
    for(const lang of ['ar','en']){
      const parts=override[lang];
      if(!Array.isArray(parts)||!parts.length||parts.some(p=>!TYPES.has(p.type)||!normalized(p.text)))throw new Error('Invalid override '+id+' '+lang);
      let original=source['full_text_'+lang];
      if (lang==='en' && text.slug==='sunan-ibn-majah' && MISSING_MAJAH.has(id) && canonicalPartition(source) && original.startsWith(clean(source.isnad_en)+' ')) original=original.slice(clean(source.isnad_en).length+1);
      if(compact(parts.map(p=>p.text).join(''))!==compact(original))throw new Error('Non-lossless override '+id+' '+lang);
      sides[lang]=parts.map(p=>({type:p.type,text:clean(p.text)}));
    }
    if(text.slug==='sunan-ibn-majah'&&MISSING_MAJAH.has(id))sides.en.unshift({type:'isnad',text:clean(source.isnad_en)});
    manual.set(id,alignParts(sides.ar,sides.en));
  }
  return {rows,manual};
}
