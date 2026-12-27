/** The finalized Aḥmad and ʿAbd al-Razzāq editions have lossless sidecars,
 * source hierarchy, and numbered editorial slots that are not independent reports.
 * Keep those slots, as remarks, rather than discarding or duplicating reports. */
import { reviewedParts } from './reviewed-segments.mjs';
import { notesOf } from './records.mjs';
const slotKinds=new Set(['edition_note_only_numbered_slot','shared_number_alias']);
const normalize = s => (s??'').replace(/\s+/gu,' ').trim();
const punctuation = s => normalize(s).replace(/\s*([،؛:".])\s*/gu,'$1');
export function faithfulSections(rows, sidecar, headings, text) {
  const slots=rows.filter(r=>slotKinds.has(r.record_type));
  if(slots.some(r=>sidecar.some(s=>s.id===r.id))) throw Error('Unexpected sidecar for an editorial slot');
  const ordered=reviewedParts(rows.filter(r=>!slotKinds.has(r.record_type)), sidecar, {sourceSlug:text.slug,punctuationSpacing:text.slug==='musannaf-abd-al-razzaq',preserveExact:true});
  const by=new Map(headings.map(h=>[h.heading_id,h]));
  const sections=[]; const first=new Map(); let current=null; let key=null;
  for(const r of rows) {
    const ids=r.heading_ids.split(' | ').filter(Boolean);
    if(ids.some(id=>!by.has(id)))throw Error('Missing heading: '+r.id);
    if(r.heading_ids!==key){
      key=r.heading_ids; current={part:{en:r.book_en,ar:r.book_ar},headingIds:ids,records:[]};
      if(r.chapter_en)current.en=r.chapter_en;
      if(r.chapter_ar)current.ar=r.chapter_ar;
      sections.push(current);
      for(const id of ids)if(!first.has(id))first.set(id,current);
    }
    const kind=['report','chain_only'].includes(r.record_type)?'report':slotKinds.has(r.record_type)||r.record_type==='commentary_only'?'remark':null;
    if(!kind)throw Error('Unknown faithful row type: '+r.record_type);
    const parts=slotKinds.has(r.record_type)?[{type:'remark',ar:r.full_text_ar,en:r.full_text_en}]:ordered.get(r.id);
    for(const l of ['ar','en']){
      const compare=text.slug==='musannaf-abd-al-razzaq'&&l==='ar'?punctuation:normalize;
      if(!parts?.length||compare(parts.map(p=>p[l]).join(' '))!==compare(r['full_text_'+l]))throw Error('Source text mismatch '+r.id+' '+l);
    }
    const record={id:r.id,kind,vol:r.volume,page:r.page_end&&r.page_end!==r.page_start?r.page_start+'-'+r.page_end:r.page_start,
      ...(r.hadith_no?{n:r.hadith_no}:{}),sourceUrl:r.shamela_url||r.source_url,citation:r.print_citation,parts};
    const notes=notesOf(r,text.notes);
    if(notes.length)record.notes=notes;
    current.records.push(record);
  }
  // Retain heading-only material in its printed position without fabricating a report.
  for(const [i,h] of headings.entries()){
    if(!first.has(h.heading_id)){
      const parent=by.get(h.parent_heading_id);
      if(!parent)throw Error('Unrepresented root heading: '+h.heading_id);
      const next=headings.slice(i+1).find(n=>first.has(n.heading_id));
      const section={en:h.heading_en,ar:h.heading_ar,part:{en:parent.heading_en,ar:parent.heading_ar},headingIds:[parent.heading_id,h.heading_id],records:[]};
      const at=next?sections.indexOf(first.get(next.heading_id)):sections.length;
      sections.splice(at<0?sections.length:at,0,section);
      first.set(h.heading_id,section);
    }
    if(h.prefatory_ar||h.prefatory_en){
      const section=first.get(h.heading_id);
      if(!h.prefatory_ar||!h.prefatory_en)throw Error('Unpaired preface: '+h.heading_id);
      (section.prefatory??=[]).push({ar:h.prefatory_ar,en:h.prefatory_en,position:h.prefatory_position,citation:h.prefatory_print_citation});
    }
  }
  return {sections:sections.map((s,i)=>({...s,n:i+1})),warnings:{whole:[],headings:[],uncertain:[]}};
}
