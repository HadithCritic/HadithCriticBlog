import { tokenize, normalizeText, refTerm, termFile, decodeTerms, searchPostings, partName, FIELD } from './hadith-search-core.mjs';
import { resultSnippet } from './hadith-search-snippet.mjs';
import { collectionAliases, relatedQueries, spellingSuggestions } from './hadith-search-suggestions.mjs';
const ROOT='/hadith-search-index/';
const PAGE=20;
const fmt=n=>n.toLocaleString('en-US');
const make=(tag,cls,content)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content!=null)e.textContent=content;return e;};
async function loadGzip(path){const response=await fetch(path);if(!response.ok)throw Error('Search index could not be loaded ('+response.status+')');let bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]===31&&bytes[1]===139){const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));bytes=new Uint8Array(await new Response(stream).arrayBuffer());}return JSON.parse(new TextDecoder().decode(bytes));}
function cacheFetch(cache,key,fn,limit){if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);return v;}const promise=fn().catch(err=>{cache.delete(key);throw err;});cache.set(key,promise);if(cache.size>limit)cache.delete(cache.keys().next().value);return promise;}
function highlighted(el, {text, marks}) {
  let at = 0;
  for (const [start, end] of marks) {
    if (end <= at) continue;
    const from = Math.max(at, start);
    if (from > at) el.append(text.slice(at, from));
    el.append(make('mark', '', text.slice(from, end)));
    at = end;
  }
  if (at < text.length) el.append(text.slice(at));
}
function shortTitle(text) {
  if (text.length <= 135) return text;
  const boundary = text.lastIndexOf(' ', 135);
  return text.slice(0, boundary > 80 ? boundary : 135) + ' …';
}
export async function initHadithSearch(){
  const root=document.querySelector('[data-hadith-search]');if(!root||root.dataset.ready)return;root.dataset.ready='true';
  const $=selector=>root.querySelector(selector);const form=$('[data-hs-form]'),input=$('#hs-query'),mode=$('[data-hs-mode]'),scope=$('[data-hs-scope]'),sort=$('[data-hs-sort]'),list=$('[data-hs-list]'),heading=$('[data-hs-result-heading]'),meta=$('[data-hs-result-meta]'),live=$('[data-hs-live]'),results=$('[data-hs-results]'),pagination=$('[data-hs-pages]'),prev=$('[data-hs-prev]'),next=$('[data-hs-next]'),pageLabel=$('[data-hs-page]'),filter=$('[data-hs-filter-query]'),container=$('[data-hs-collections]'),matching=$('[data-hs-matches]');
  const hints = $('[data-hs-hints]');
  const initial=list.firstElementChild.cloneNode(true),termCache=new Map(),docCache=new Map(),controls=new Map(),selected=new Set();let manifest,baseHits=null,page=0,searchVersion=0,renderVersion=0,activeTokens=[],counts=new Map();
  const busy=b=>results.setAttribute('aria-busy',String(b));
  const message=(title,body)=>{const box=make('div','hs-empty');box.append(make('h3','',title),make('p','',body));list.replaceChildren(box);pagination.hidden=true;};
  const status=(h,m)=>{heading.textContent=h;meta.textContent=m;live.textContent=h+'. '+m;};
  function showSuggestions(label, queries) {
    hints.hidden = !queries.length;
    hints.replaceChildren();
    if (!queries.length) return;
    hints.append(make('span', '', label));
    for (const query of queries) {
      const button = make('button', '', query);
      button.type = 'button';
      button.dir = 'auto';
      button.dataset.hsSuggestion = query;
      hints.append(button);
    }
  }
  const byDoc=id=>{let lo=0,hi=manifest.collections.length-1;while(lo<=hi){const mid=(lo+hi)>>1,c=manifest.collections[mid];if(id<c.first)hi=mid-1;else if(id>=c.end)lo=mid+1;else return mid;}return -1;};
  const asset=path=>ROOT+'data/'+manifest.version+'/'+path;
  const getDoc=async id=>{const n=Math.floor(id/manifest.docChunk);const rows=await cacheFetch(docCache,n,()=>loadGzip(asset('docs/'+n+'.json.gz')),28);return rows[id%manifest.docChunk];};
  async function getTerms(tokens) {
    const entries = await Promise.all([...new Set(tokens)].map(async term => {
      const file = termFile(term, manifest.isolated);
      const bucket = await cacheFetch(termCache, file, () => loadGzip(asset(file)), 24);
      return [term, Object.hasOwn(bucket, term) ? bucket[term] : undefined];
    }));
    return decodeTerms(entries);
  }
  const updateURL=()=>{const params=new URLSearchParams();if(input.value.trim())params.set('q',input.value.trim());if(scope.value!=='all'&&mode.value!=='number')params.set('scope',scope.value);if(mode.value!=='all')params.set('mode',mode.value);if(sort.value!=='relevance')params.set('sort',sort.value);const excluded=manifest.collections.filter((c,i)=>!selected.has(i)).map(c=>c.slug);if(excluded.length)params.set('exclude',excluded.join(','));const q=params.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:''));};
  function refreshFilterCounts(){for(const [i,control] of controls){control.checkbox.checked=selected.has(i);control.count.textContent=fmt(baseHits!==null?(counts.get(i)??0):manifest.collections[i].reports);control.count.title=baseHits!==null?'Matching passages':'Reports in this collection';} $('[data-hs-selected]').textContent=selected.size+' / '+manifest.collections.length;matching.disabled=baseHits===null;recomputeGroups();}
  function recomputeGroups(){const text=normalizeText(filter.value);for(const fieldset of container.querySelectorAll('.hs-group')){let visible=0;for(const row of fieldset.querySelectorAll('.hs-collection')){const i=manifest.collections.findIndex(c=>c.slug===row.dataset.slug);row.hidden=Boolean((text&&!row.dataset.name.includes(text))||(baseHits!==null&&matching.checked&&!(counts.get(i)>0)));if(!row.hidden)visible++;}fieldset.hidden=visible===0;}}
  function selectAll(value,subset=null){for(const i of subset??manifest.collections.keys())if(value)selected.add(i);else selected.delete(i);refreshFilterCounts();page=0;updateURL();if(baseHits!==null)render();}
  function renderCollections(){container.replaceChildren();for(const category of manifest.categories){const group=make('fieldset','hs-group');group.append(make('legend','',category.title));const ids=manifest.collections.map((c,i)=>[c,i]).filter(([c])=>c.category===category.id);if(!ids.length)continue;const groupButton=make('button','hs-group__select','Toggle category');groupButton.type='button';groupButton.addEventListener('click',()=>selectAll(!ids.every(([,i])=>selected.has(i)),ids.map(([,i])=>i)));group.append(groupButton);for(const [c,i] of ids){const row=make('label','hs-collection');row.dataset.slug=c.slug;row.dataset.name=normalizeText([c.title,c.ar,c.gloss,c.compiler,c.slug,...collectionAliases(c.slug)].join(' '));const cb=make('input');cb.type='checkbox';cb.checked=selected.has(i);cb.addEventListener('change',()=>{if(cb.checked)selected.add(i);else selected.delete(i);refreshFilterCounts();page=0;updateURL();if(baseHits!==null)render();});const title=make('span','',c.title);title.append(make('small','',c.compiler+' · d. '+c.died+' AH'));const count=make('b','','');controls.set(i,{checkbox:cb,count});row.append(cb,title,count);group.append(row);}container.append(group);}refreshFilterCounts();}
  function hitCard(doc,tokens){const [ci,pn,anchor,label,vol,printedPage,kind,section,parts]=doc,c=manifest.collections[ci];const href='/projects/hadith/'+c.slug+'/'+(pn?pn+'/':'')+'#'+encodeURIComponent(anchor);const item=make('article','hs-hit');const top=make('div','hs-hit__meta'),left=make('div');const title=make('a','hs-hit__title',c.title);title.href=href;left.append(title,make('p','hs-hit__compiler',c.compiler+' · d. '+c.died+' AH'));const ref=[label?'No. '+label:kind==='report'?'Unnumbered report':kind==='remark'?'Commentary':'Source passage',printedPage?(vol?'Vol. '+vol+', p. '+printedPage:'p. '+printedPage):''].filter(Boolean).join(' · ');top.append(left,make('span','hs-hit__ref',ref));item.append(top);
    const snippet = resultSnippet(parts, tokens, mode.value === 'number' ? 0 : (FIELD[scope.value] ?? 0));
    item.append(make('p', 'hs-hit__field', partName(snippet.type)));
    const cols = make('div', 'hs-hit__text');
    for (const lang of ['en', 'ar']) {
      const para = make('p');
      para.lang = lang;
      if (lang === 'ar') para.dir = 'rtl';
      if (snippet[lang].text) highlighted(para, snippet[lang]);
      else para.textContent = '—';
      cols.append(para);
    }
    item.append(cols);
   const footer=make('div','hs-hit__footer');const chapter=make('span','',section?shortTitle(section):'');const link=make('a','','Open full report →');link.href=href;footer.append(chapter,link);item.append(footer);return item;
  }
  async function render(){const serial=++renderVersion;const selectedHits=baseHits?.filter(h=>selected.has(h.ci))??[];if(sort.value==='earliest')selectedHits.sort((a,b)=>a.id-b.id);else if(sort.value==='latest')selectedHits.sort((a,b)=>manifest.collections[b.ci].died-manifest.collections[a.ci].died||a.id-b.id);const n=selectedHits.length;const distinct=new Set(selectedHits.map(h=>h.ci)).size;status(fmt(n)+(n===1?' match':' matches'),n?'Across '+distinct+' compilation'+(distinct===1?'':'s'):'');
   if (mode.value === 'number' || !selected.size) showSuggestions('', []);
   else {
     const query = input.value.trim();
     const corrections = baseHits?.length === 0 ? spellingSuggestions(query) : [];
     if (corrections.length) showSuggestions('Did you mean?', corrections);
     else showSuggestions('Also search', relatedQueries(query));
   }
   if(!n){busy(false);message('No matching passages',selected.size===0?'Select at least one compilation.':'Try a different phrase, use All words, or include more compilations.');return;}
   const max=Math.ceil(n/PAGE);page=Math.min(Math.max(0,page),max-1);const slice=selectedHits.slice(page*PAGE,(page+1)*PAGE);busy(true);pagination.hidden=true;list.replaceChildren(make('p','hs-muted','Loading matching passages…'));
   try{const docs=await Promise.all(slice.map(h=>getDoc(h.id)));if(serial!==renderVersion)return;const tokens=mode.value==='number'?[]:activeTokens;const fragment=document.createDocumentFragment();for(const doc of docs){if(!doc)throw Error('Missing source passage');fragment.append(hitCard(doc,tokens));}list.replaceChildren(fragment);pageLabel.textContent=fmt(page*PAGE+1)+'–'+fmt(Math.min(n,(page+1)*PAGE))+' of '+fmt(n);prev.disabled=page===0;next.disabled=page>=max-1;pagination.hidden=false;busy(false);}catch(error){if(serial===renderVersion){busy(false);message('Could not load matching passages','Please try again. '+error.message);}}
  }
  async function runSearch(){if(!manifest)return;const query=input.value.trim(),serial=++searchVersion;++renderVersion;page=0;scope.disabled=mode.value==='number';activeTokens=mode.value==='number'?(query&&normalizeText(query)?[refTerm(query)]:[]):tokenize(query);showSuggestions('', []);updateURL();if(!activeTokens.length){baseHits=null;counts.clear();refreshFilterCounts();status('Find a report','');list.replaceChildren(initial.cloneNode(true));pagination.hidden=true;busy(false);return;}
   if(activeTokens.length>28){busy(false);message('Search is too long','Use at most 28 words per search.');return;}busy(true);pagination.hidden=true;status('Searching the corpus','');list.replaceChildren(make('p','hs-muted','Searching the indexed Arabic and English text…'));
   try{const {lookup, frequencies}=await getTerms(activeTokens);if(serial!==searchVersion)return;const field=mode.value==='number'?0:(FIELD[scope.value]??0);baseHits=searchPostings(activeTokens,lookup,{mode:mode.value,field,frequencies,records:manifest.records}).map(h=>({...h,ci:byDoc(h.id)}));counts=new Map();for(const h of baseHits)counts.set(h.ci,(counts.get(h.ci)??0)+1);refreshFilterCounts();await render();}catch(error){if(serial===searchVersion){busy(false);status('Search unavailable','');message('Could not search the archive','Please retry. '+error.message);}}
  }
  form.addEventListener('submit',event=>{event.preventDefault();runSearch();});mode.addEventListener('change',()=>{scope.disabled=mode.value==='number';input.placeholder=mode.value==='number'?'Enter the edition’s report number…':'Enter a phrase or narrator…';if(input.value.trim())runSearch();});scope.addEventListener('change',()=>{if(input.value.trim())runSearch();});sort.addEventListener('change',()=>{page=0;if(manifest)updateURL();if(baseHits!==null)render();});filter.addEventListener('input',recomputeGroups);matching.addEventListener('change',recomputeGroups);$('[data-hs-all]').addEventListener('click',()=>selectAll(true));$('[data-hs-none]').addEventListener('click',()=>selectAll(false));prev.addEventListener('click',()=>{page--;render();results.scrollIntoView({block:'start'});});next.addEventListener('click',()=>{page++;render();results.scrollIntoView({block:'start'});});root.addEventListener('click',event=>{const button=event.target.closest('[data-hs-example]');if(button){input.value=button.dataset.hsExample;mode.value='all';scope.value='all';runSearch();}});
  hints.addEventListener('click', event => {
    const choice = event.target.closest('[data-hs-suggestion]');
    if (!choice) return;
    input.value = choice.dataset.hsSuggestion;
    input.focus();
    runSearch();
  });
  if(matchMedia('(max-width:850px)').matches)$('[data-hs-filter-panel]').open=false;
  try{const res=await fetch(ROOT+'manifest.json',{cache:'no-cache'});if(!res.ok)throw Error('Index manifest unavailable');manifest=await res.json();const params=new URLSearchParams(location.search);const excluded=new Set((params.get('exclude')??'').split(','));manifest.collections.forEach((c,i)=>{if(!excluded.has(c.slug))selected.add(i);});input.value=(params.get('q')??'').slice(0,250);if(['all','phrase','number'].includes(params.get('mode')))mode.value=params.get('mode');if(['all','matn','isnad','other'].includes(params.get('scope')))scope.value=params.get('scope');if(['relevance','earliest','latest'].includes(params.get('sort')))sort.value=params.get('sort');scope.disabled=mode.value==='number';renderCollections();if(input.value.trim())runSearch();}catch(error){container.replaceChildren(make('p','hs-muted','Compilation index unavailable.'));status('Search unavailable','');message('Search index unavailable','Please refresh the page to try again.');}
}
