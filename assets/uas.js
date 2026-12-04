const lang=document.body.dataset.lang,zh=lang==='zh',t=(a,b)=>zh?a:b;
const $=id=>document.getElementById(id);
const methods={attack:t('直接袭击事件','Direct attack'),payload:t('非法载荷运输','Illicit payload transport'),surveillance:t('非法监视','Illicit surveillance'),disruption:t('运营干扰','Operational disruption'),intrusion:t('未经授权的空域侵入','Unauthorized airspace entry'),sighting:t('无人机目击报告','Drone sighting report'),other:t('其他无人机安全事件','Other UAS security incident')};
const actors={state:t('国家行为体','State actor'),armed:t('非国家武装组织','Non-state armed group'),terrorist:t('恐怖组织','Terrorist organisation'),criminal:t('犯罪人员','Criminal actor'),protesters:t('抗议人员','Protester'),individual:t('个人','Individual'),unknown:t('未知主体','Unknown actor')};
const kinds={event:t('单一事件 / 目击报告','Single event / sighting'),aggregate:t('时段汇总通报','Reporting-window summary'),report:t('新闻及声明','News / statement')};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const value=x=>x?.[lang]||x?.en||'';
const dateLabel=r=>r.date?(r.dateEnd&&r.dateEnd!==r.date?r.date+' – '+r.dateEnd:r.date):t('事件日期未注明','Event date unspecified');
const keys=['query','country','year','method','actor','kind','source','from','to','sort','period'];
const params=new URLSearchParams(location.search);
let all=[],filtered=[],page=1,mapData=[],revision=document.body.dataset.revision;
const pageSize=50;
const countryNames=new Intl.DisplayNames([lang],{type:'region'});
function chooseCountry(code,name){
 if(![...$('country').options].some(o=>o.value===code))options('country',[[code,name||countryNames.of(code)||code]]);
 $('country').value=code;run();
}
function options(id,items){for(const [key,label] of items){const o=document.createElement('option');o.value=key;o.textContent=label;$(id).append(o);}}
function applyURL(){for(const k of keys)if(params.has(k))$(k).value=params.get(k);}
function syncURL(){const q=new URLSearchParams();for(const k of keys){const v=$(k).value;if(v&&!(k==='sort'&&v==='newest')&&!(k==='period'&&v==='year'))q.set(k,v);}history.replaceState(null,'',location.pathname+(q.size?'?'+q:''));$('language').href=`/uas/${zh?'en':'zh'}/`+(q.size?'?'+q:'');}
function counts(rows,key){return rows.reduce((a,r)=>(a[r[key]]=(a[r[key]]||0)+1,a),{});}
function run(reset=true){
 if(reset)page=1;
 const q=$('query').value.trim().toLocaleLowerCase(),year=$('year').value,from=$('from').value,to=$('to').value;
 filtered=all.filter(r=>{
  if(q&&!r.search.includes(q))return false;
  for(const [id,key] of [['country','countryCode'],['method','method'],['actor','actor'],['kind','recordKind'],['source','source']])if($(id).value&&$(id).value!==r[key])return false;
  if(year&&!r.date?.startsWith(year))return false;
  const start=r.date?.length===7?r.date+'-01':r.date;
  const end=r.dateEnd||(r.date?.length===7?r.date+'-31':r.date);
  if(from&&(!end||end<from))return false;
  if(to&&(!start||start>to))return false;
  return true;
 }).sort((a,b)=>((a.date||a.publishedAt||'').localeCompare(b.date||b.publishedAt||'')||a.id.localeCompare(b.id))*($('sort').value==='oldest'?1:-1));
 syncURL();renderRows();renderStats();renderMap();renderChart();
}
function renderRows(){
 const max=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.min(page,max);
 $('result-count').textContent=t(`筛选结果 ${filtered.length.toLocaleString()} 条 / 全库 ${all.length.toLocaleString()} 条`,`${filtered.length.toLocaleString()} results / ${all.length.toLocaleString()} total records`);
 $('records').innerHTML=filtered.slice((page-1)*pageSize,page*pageSize).map(r=>`<article class="record"><div><time>${esc(dateLabel(r))}</time><span class="place">${esc(value(r.country))}</span></div><div><div class="meta"><span class="tag">${esc(methods[r.method]||r.method)}</span><span>${esc(kinds[r.recordKind])}</span><span>${esc(r.source)}</span></div><h3><a href="/uas/${lang}/record/?id=${encodeURIComponent(r.id)}">${esc(value(r.title))}</a></h3><div class="meta"><span>${esc(value(r.location))}</span><span>${esc(actors[r.actor]||r.actor)}</span><span>${esc(r.id)}</span></div></div></article>`).join('')||`<p class="empty">${t('没有符合这些条件的记录。','No records match these filters.')}</p>`;
 $('page').textContent=t(`第 ${page} / ${max} 页`,`${page} / ${max}`);$('prev').disabled=page<=1;$('next').disabled=page>=max;
}
function renderStats(){
 const m=counts(filtered,'method'),countries=new Set(filtered.map(r=>r.countryCode).filter(c=>!['ZZ','XN'].includes(c)));
 const values=[[filtered.length,t('收录记录','Archive records')],[countries.size,t('国家及地区','Countries / territories')],[m.attack||0,t('袭击事件及通报','Attack events / reports')],[m.sighting||0,t('目击报告','Sighting reports')]];
 $('stats').innerHTML=values.map(([n,label])=>`<div class="stat"><b>${n.toLocaleString()}</b><span>${label}</span></div>`).join('');
}
function renderMap(){
 const c=counts(filtered,'countryCode'),max=Math.max(1,...Object.values(c));
 if(mapData.length){
  $('map').innerHTML=`<svg viewBox="0 0 900 430" role="group" aria-label="${t('按国家显示收录记录数','Archive record counts by country')}">${mapData.map(f=>{
   const n=c[f.code]||0,colour=n?`hsl(0 61% ${22+Math.log1p(n)/Math.log1p(max)*36}%)`:'#242831';
   const name=all.find(r=>r.countryCode===f.code)?.country?.[lang]||countryNames.of(f.code)||f.name;
   return `<path d="${f.path}" fill="${colour}" data-code="${esc(f.code)}" tabindex="0" role="button" aria-label="${esc(name)}: ${n}"><title>${esc(name)}: ${n.toLocaleString()}</title></path>`;
  }).join('')}</svg>`;
  $('map').querySelectorAll('path').forEach(el=>{
   const choose=()=>chooseCountry(el.dataset.code);
   el.addEventListener('click',choose);el.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose();}});
   el.addEventListener('mouseenter',()=>{$('map-caption').textContent=el.getAttribute('aria-label');});
   el.addEventListener('focus',()=>{$('map-caption').textContent=el.getAttribute('aria-label');});
  });
 }else $('map').textContent=t('国家列表','Country list');
 $('country-list').innerHTML=Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([code,n])=>`<button data-code="${esc(code)}">${esc(value(all.find(r=>r.countryCode===code)?.country)||code)} · ${n.toLocaleString()}</button>`).join('');
 $('country-list').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('country').value=b.dataset.code;run();});
}
function renderChart(){
 const monthly=$('period').value==='month',counts={};
 for(const r of filtered)if(r.date){const k=r.date.slice(0,monthly?7:4);counts[k]=(counts[k]||0)+1;}
 const entries=Object.entries(counts).sort((a,b)=>b[0].localeCompare(a[0])),max=Math.max(1,...Object.values(counts));
 $('chart').innerHTML=entries.map(([d,n])=>`<button class="bar-row" data-date="${d}" aria-label="${d}: ${n}"><span>${d}</span><i style="width:${n/max*100}%"></i><em>${n.toLocaleString()}</em></button>`).join('')||`<p class="empty">${t('没有带事件日期的记录。','No dated event records.')}</p>`;
 $('chart').querySelectorAll('button').forEach(b=>b.onclick=()=>{const d=b.dataset.date;if(d.length===7){$('from').value=d+'-01';const [y,m]=d.split('-').map(Number);$('to').value=d+'-'+new Date(y,m,0).getDate();}else $('year').value=d;run();});
}
async function detail(id){
 const i=all.find(r=>r.id===id);if(!i)throw Error(t('未找到此档案编号。','Record ID not found.'));
 const response=await fetch(`/content/uas/${revision}/${i.shard}.json`);if(!response.ok)throw Error('HTTP '+response.status);
 const r=(await response.json()).find(r=>r.id===id);if(!r)throw Error('Missing record');
 $('browse').hidden=true;$('detail').hidden=false;$('language').href=`/uas/${zh?'en':'zh'}/record/?id=${encodeURIComponent(id)}`;
 document.title=value(r.title)+' | RAVEN';document.querySelector('link[rel="canonical"]').href=`https://www.ravenlong.com/uas/${lang}/record/?id=${encodeURIComponent(id)}`;
 const fields=[[t('事件日期','Event date'),dateLabel(r)],[t('地点','Location'),value(r.location)],[t('事件类型','Type of incident'),methods[r.method]],[t('高层级威胁性质','Threat methodology'),value(r.threatMethodology)],[t('涉事主体','Actor'),actors[r.actor]||r.actor],[t('档案形式','Record scope'),kinds[r.recordKind]],[t('信息发布时间','Source publication time'),r.publishedAt||t('原始数据未注明','Not specified in source data')],[t('新闻来源','Source'),r.source],[t('来源编号','Source record'),r.sourceRecord||r.id]];
 $('detail').innerHTML=`<a class="back" href="/uas/${lang}/">${t('返回档案','Back to archive')}</a><h2>${esc(value(r.title))}</h2><dl class="detail-grid">${fields.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><h3>${t('新闻及事件事实','Event report')}</h3><p class="body">${esc(value(r.report))}</p><h3>${t('主体及事件背景','Actor / scenario')}</h3><p>${esc(value(r.scenario))}</p>${r.originalReport?`<details><summary>${t('查看原始 FAA 报告（英文）','Original FAA report (English)')}</summary><p class="original">${esc(r.originalReport)}</p></details>`:''}<h3>${t('原始新闻链接','Original sources')}</h3><ul class="sources">${r.sourceUrls.filter(u=>/^https?:\/\//.test(u)).map(u=>{const s=r.sources?.find(s=>s.url===u);return`<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(s?.name||new URL(u).hostname)}</a>${s?.publishedAt?` <small> · ${esc(s.publishedAt)}</small>`:''}</li>`;}).join('')}</ul>`;
}
async function init(){
 const resp=await fetch(`/content/uas/${revision}/index.json`);if(!resp.ok)throw Error('HTTP '+resp.status);all=await resp.json();
 for(const r of all)r.search=[r.id,...Object.values(r.title||{}),...Object.values(r.location||{}),...Object.values(r.country||{}),r.source,methods[r.method],actors[r.actor]].join(' ').toLocaleLowerCase();
 const countries=new Map(all.map(r=>[r.countryCode,value(r.country)]));
 options('country',[...countries].sort((a,b)=>a[1].localeCompare(b[1],lang)));
 options('year',[...new Set(all.map(r=>r.date?.slice(0,4)).filter(Boolean))].sort().reverse().map(y=>[y,y]));
 options('method',Object.entries(methods));options('actor',Object.entries(actors));options('source',[...new Set(all.map(r=>r.source))].sort().map(s=>[s,s]));applyURL();
 let timer;for(const k of keys)$(k).addEventListener(k==='query'?'input':'change',()=>{clearTimeout(timer);timer=setTimeout(()=>run(),k==='query'?120:0);});
 $('reset').onclick=()=>{for(const k of keys)$(k).value=k==='sort'?'newest':k==='period'?'year':'';run();};
 $('prev').onclick=()=>{page--;renderRows();$('records').scrollIntoView({block:'start'});};$('next').onclick=()=>{page++;renderRows();$('records').scrollIntoView({block:'start'});};
 if(params.get('id'))await detail(params.get('id'));else run();
 try{const response=await fetch('/content/uas-countries.json');if(response.ok){mapData=await response.json();if(!params.get('id'))renderMap();}}catch{}
}
init().catch(e=>{$('error').hidden=false;$('error').textContent=t('档案加载失败：','Archive could not load: ')+e.message;$('result-count').textContent=t('请刷新重试。','Refresh to retry.');});
