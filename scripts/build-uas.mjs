import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';

const archive=JSON.parse(readFileSync('content/uas-historical.json','utf8'));
const records=archive.records;
for(const r of records){r.countryCode||='ZZ';r.country||={zh:'未注明',en:'Unspecified'};r.source||='Legacy archive';r.report||=r.title;r.scenario||={zh:'原始参考资料所载事件。',en:'Event recorded in the original reference.'};r.recordKind||='event';r.actor=({'state-linked':'state','alleged terrorist':'terrorist'})[r.actor]||r.actor;}
const hash=x=>createHash('sha256').update(x).digest('hex').slice(0,16);
const revision=hash(JSON.stringify(archive));
const dir=`dist/content/uas/${revision}`;mkdirSync(dir,{recursive:true});
const groups=new Map();
const index=records.map((r,i)=>{
 const shard=Math.floor(i/200);
 if(!groups.has(shard))groups.set(shard,[]);groups.get(shard).push(r);
 return {id:r.id,date:r.date,dateEnd:r.dateEnd,datePrecision:r.datePrecision,publishedAt:r.publishedAt,countryCode:r.countryCode,country:r.country,location:r.location,title:r.title,method:r.method,actor:r.actor,source:r.source,recordKind:r.recordKind,shard};
});
for(const [shard,items] of groups)writeFileSync(`${dir}/${shard}.json`,JSON.stringify(items));
writeFileSync(`${dir}/index.json`,JSON.stringify(index));
const totals={};for(const r of records)totals[r.source]=(totals[r.source]||0)+1;
const manifest={schemaVersion:2,revision,updatedAt:archive.updatedAt,total:records.length,sources:totals,index:`/content/uas/${revision}/index.json`,base:`/content/uas/${revision}/`,shards:groups.size};
writeFileSync('dist/content/uas-release.json',JSON.stringify(manifest));
// Workers static assets have a per-file limit. The repository keeps the full
// database; the public API serves immutable, bounded record shards.
writeFileSync('dist/content/uas-historical.json',JSON.stringify({schemaVersion:2,total:records.length,manifest:'/content/uas-release.json'}));

// A locally bundled country map also works when tile services are unavailable.
if(existsSync('dist/assets/geo/countries.geojson')){
 const geo=JSON.parse(readFileSync('dist/assets/geo/countries.geojson','utf8'));
 const projected=[];
 for(const f of geo.features){
  const p=f.properties;const code=p['ISO3166-1-Alpha-2']||p.ISO_A2||p.iso_a2;
  if(!code||code==='-99')continue;
  const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];
  const points=[];
  const path=polys.map(poly=>poly.map(ring=>{
   const step=Math.max(1,Math.floor(ring.length/180));
   const sampled=ring.filter((_,i)=>i%step===0||i===ring.length-1);
   return sampled.map(([x,y],i)=>{const a=(x+180)*2.5,b=(90-y)*2.5;points.push([a,b]);return(i?'L':'M')+a.toFixed(1)+','+b.toFixed(1)}).join('')+'Z';
  }).join('')).join('');
  projected.push({code,name:p.name||p.ADMIN||p.NAME,path});
 }
 writeFileSync('dist/content/uas-countries.json',JSON.stringify(projected));
}

const js=readFileSync('assets/uas.js','utf8'),css=readFileSync('assets/uas.css','utf8');
const jsFile=`uas.${hash(js)}.js`,cssFile=`uas.${hash(css)}.css`;
writeFileSync('dist/assets/'+jsFile,js);writeFileSync('dist/assets/'+cssFile,css);
for(const lang of ['zh','en']){
 const zh=lang==='zh';const t=(a,b)=>zh?a:b;
 const title=t('全球无人机新闻与事件档案','Global Drone News & Incident Archive');
 const html=`<!doctype html><html lang="${zh?'zh-CN':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${t('检索全球无人机新闻、事件事实与历史报告。按国家、日期、事件类型及主体筛选。','Search worldwide drone news, incident facts and historical reports by country, date, category and actor.')}"><title>${title} | RAVEN</title><link rel="canonical" href="https://www.ravenlong.com/uas/${lang}/"><link rel="alternate" hreflang="zh" href="https://www.ravenlong.com/uas/zh/"><link rel="alternate" hreflang="en" href="https://www.ravenlong.com/uas/en/"><link rel="stylesheet" href="/assets/${cssFile}"><script type="module" src="/assets/${jsFile}"></script></head><body data-lang="${lang}" data-revision="${revision}"><a class="skip" href="#archive">${t('跳至档案','Skip to archive')}</a><header class="top"><a class="brand" href="/${lang}/">RAVEN<span>PREPARED FOR THE UNPREDICTABLE</span></a><nav><a href="/security/${lang}/">${t('全球安全动态','Security news')}</a><a id="language" href="/uas/${zh?'en':'zh'}/" lang="${zh?'en':'zh'}">🌐 ${zh?'English':'中文'}</a></nav></header><main><section class="hero"><p class="eyebrow">RAVEN / GLOBAL UAS ARCHIVE</p><h1>${title}</h1><p class="lead">${t('全球公开新闻、历史事件与航空目击报告。','Public news, historical incidents and aviation sighting reports worldwide.')}</p><p class="release">${t('已收录','Records')} <strong>${records.length.toLocaleString()}</strong> · <span id="updated">${archive.updatedAt?.slice(0,10)||''}</span></p></section><div id="error" role="alert" hidden></div><section id="detail" hidden></section><div id="browse"><section id="archive" class="search-panel" aria-label="${t('检索档案','Search archive')}"><label class="search-label" for="query">${t('搜索档案','Search the archive')}</label><input id="query" type="search" placeholder="${t('标题、地点、来源或记录编号','Headline, location, source or record ID')}" autocomplete="off"><div class="filters"><label>${t('国家及地区','Country / territory')}<select id="country"><option value="">${t('全部','All')}</option></select></label><label>${t('年份','Year')}<select id="year"><option value="">${t('全部','All')}</option></select></label><label>${t('事件类型','Incident type')}<select id="method"><option value="">${t('全部','All')}</option></select></label><label>${t('涉事主体','Actor')}<select id="actor"><option value="">${t('全部','All')}</option></select></label><label>${t('档案形式','Record scope')}<select id="kind"><option value="">${t('全部记录','All records')}</option><option value="event">${t('单一事件 / 目击报告','Single event / sighting')}</option><option value="aggregate">${t('时段汇总通报','Reporting-window summary')}</option><option value="report">${t('新闻及声明','News / statement')}</option></select></label><label>${t('信源','Source')}<select id="source"><option value="">${t('全部','All')}</option></select></label><label>${t('开始日期','From')}<input id="from" type="date"></label><label>${t('结束日期','To')}<input id="to" type="date"></label></div><div class="filter-actions"><button id="reset" type="button">${t('清除筛选','Clear filters')}</button><span id="result-count" role="status" aria-live="polite">${t('正在加载档案…','Loading archive…')}</span></div></section><section class="statistics"><div id="stats" class="stats"></div><div class="visuals"><section class="map-panel"><div class="panel-title"><h2>${t('全球国家级记录分布','Records by country')}</h2><span id="map-caption">${t('点击国家筛选','Select a country to filter')}</span></div><div id="map" aria-label="${t('全球国家事件统计地图','World country record map')}"></div><div id="country-list" class="country-list"></div></section><section class="chart-panel"><div class="panel-title"><h2>${t('收录数量','Archive counts')}</h2><select id="period" aria-label="${t('统计周期','Chart period')}"><option value="year">${t('年度','Yearly')}</option><option value="month">${t('月度','Monthly')}</option></select></div><div id="chart" class="chart"></div><p class="hint">${t('按事件日期统计；未注明事件日期的声明单独列出。汇总通报按记录计数。','Counts use event dates; statements without an event date are listed separately. Summary bulletins count as records.')}</p></section></div></section><section class="results"><div class="panel-title"><h2>${t('新闻与历史档案','News & historical archive')}</h2><label>${t('排序','Sort')} <select id="sort"><option value="newest">${t('最新在前','Newest first')}</option><option value="oldest">${t('最早在前','Oldest first')}</option></select></label></div><div id="records"></div><div class="pagination"><button id="prev">${t('上一页','Previous')}</button><span id="page" role="status"></span><button id="next">${t('下一页','Next')}</button></div></section></div><noscript>${t('启用 JavaScript 可搜索和筛选全部记录。','Enable JavaScript to search and filter the archive.')} <a href="/content/uas/${revision}/index.json">JSON</a></noscript></main><footer>RAVEN · ${t('新闻 · 事件事实 · 分类','News · Event facts · Classification')}<a href="/${lang}/">${t('返回主站','Main website')}</a></footer></body></html>`;
 for(const route of [`dist/uas/${lang}`,`dist/uas/${lang}/record`]){mkdirSync(route,{recursive:true});writeFileSync(route+'/index.html',html);}
}
const sitemap=readFileSync('dist/sitemap.xml','utf8');
writeFileSync('dist/sitemap.xml',sitemap.replace('</urlset>',['zh','en'].map(l=>`<url><loc>https://www.ravenlong.com/uas/${l}/</loc></url>`).join('')+'</urlset>'));
console.log('UAS_BUILD',JSON.stringify(manifest));
