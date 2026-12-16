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
 const protectionSections=[["战略与规划","Strategy and planning","将无人机风险纳入现有场所安保战略，明确保护目标、可接受风险、资源及决策责任。","Integrate drone risk into the existing site security strategy, defining protection objectives, acceptable risk, resources and accountability."],["威胁与风险评估","Threat and risk assessment","结合历史事件、合法飞行活动及业务影响开展风险评估，并定期复审。","Assess risk using incident history, legitimate flight activity and business impacts, and review regularly."],["减少违规飞行","Reducing negligent and reckless use","通过公众教育、社区沟通和依法发布的飞行限制信息减少误入及违规活动。","Reduce inadvertent and unlawful activity through public education, community engagement and lawful airspace information."],["实体防护","Physical protection","由专业人员根据人员安全和业务连续性要求评估建筑防护、信息保护及现有设施的适用性。","Have qualified specialists assess building protection, information protection and existing facilities against life safety and continuity requirements."],["反无人机技术","Counter-UAS technology","区分探测、跟踪、识别与干预功能。采购应以业务需求、合法权限、独立性能验证及现场验收为基础。","Distinguish detection, tracking, identification and intervention. Procurement should reflect business requirements, legal authority, independent performance validation and site acceptance."],["报告与响应","Reporting and response","建立统一报告渠道、授权决策、人员安全措施和应急协调机制。发现坠落或可疑设备时保持距离并联系主管部门。","Establish unified reporting, authorised decisions, personnel safety measures and emergency coordination. Keep clear of grounded or suspicious equipment and contact competent authorities."],["复审与改进","Review and improvement","通过演练、事件复盘及定期管理评审验证人员、程序与技术的整体有效性。","Validate people, procedures and technology through exercises, incident reviews and periodic management review."]];
 const protectionTitle=t('无人机威胁与场所防护','Drone Threats & Site Protection');
 const protectionHtml=zh?protectionGuide(cssFile):`<!doctype html><html lang="${zh?'zh-CN':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${protectionTitle} | RAVEN</title><link rel="stylesheet" href="/assets/${cssFile}"><style>.guide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:1rem}.guide-grid a{display:block;padding:1.5rem;border:1px solid #777;color:inherit;text-decoration:none}.guide-grid a:hover{border-color:#fff}.guide-grid h2{font-size:1.35rem}.guide-grid p{line-height:1.65}.guide-body{max-width:850px;margin:auto}.guide-body p{line-height:1.8}</style></head><body><header class="top"><a class="brand" href="/${lang}/">RAVEN</a><nav><a href="/uas/${lang}/">${t('事件档案','Incident archive')}</a><a href="/uas/${zh?'en':'zh'}/protection/">${zh?'English':'中文'}</a></nav></header><main><section class="hero"><p class="eyebrow">RAVEN / C-UAS KNOWLEDGE</p><h1>${protectionTitle}</h1><p class="lead">${t('从风险评估到防护方案，再到运行与复审。','From risk assessment to protective measures, operations and review.')}</p></section><section class="search-panel guide-body"><h2>${t('认识无人机系统','Understanding UAS')}</h2><p>${t('无人机系统通常包括飞行器、地面控制系统及通信链路。场所防护需要同时考虑合法使用、违规飞行与安全事件。','An uncrewed aircraft system typically includes an aircraft, ground control system and communications link. Site protection considers legitimate use, unlawful flight and security incidents.')}</p><svg viewBox="0 0 600 100" width="100%" role="img" aria-label="UAS components"><g fill="none" stroke="currentColor"><rect x="10" y="20" width="170" height="60" rx="5"/><rect x="420" y="20" width="170" height="60" rx="5"/><path d="M180 50H420 M190 42L180 50L190 58 M410 42L420 50L410 58"/></g><g fill="currentColor" text-anchor="middle" font-size="15"><text x="95" y="55">UAV</text><text x="300" y="40">${t('通信链路','Data link')}</text><text x="505" y="55">GCS</text></g></svg></section><div class="guide-grid">${protectionSections.map((a,i)=>`<a href="#chapter-${i+1}"><p class="eyebrow">0${i+1}</p><h2>${t(a[0],a[1])}</h2><p>${t(a[2],a[3])}</p></a>`).join('')}</div>${protectionSections.map((a,i)=>`<section class="search-panel guide-body" id="chapter-${i+1}"><h2>0${i+1} / ${t(a[0],a[1])}</h2><p>${t(a[2],a[3])}</p></section>`).join('')}</main><footer>RAVEN</footer></body></html>`;
 mkdirSync('dist/uas/'+lang+'/protection',{recursive:true});
 writeFileSync('dist/uas/'+lang+'/protection/index.html',protectionHtml);
 const html=`<!doctype html><html lang="${zh?'zh-CN':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${t('检索全球无人机新闻、事件事实与历史报告。按国家、日期、事件类型及主体筛选。','Search worldwide drone news, incident facts and historical reports by country, date, category and actor.')}"><title>${title} | RAVEN</title><link rel="canonical" href="https://www.ravenlong.com/uas/${lang}/"><link rel="alternate" hreflang="zh" href="https://www.ravenlong.com/uas/zh/"><link rel="alternate" hreflang="en" href="https://www.ravenlong.com/uas/en/"><link rel="stylesheet" href="/assets/${cssFile}"><script type="module" src="/assets/${jsFile}"></script></head><body data-lang="${lang}" data-revision="${revision}"><a class="skip" href="#archive">${t('跳至档案','Skip to archive')}</a><header class="top"><a class="brand" href="/${lang}/">RAVEN<span>PREPARED FOR THE UNPREDICTABLE</span></a><nav><a href="/uas/${lang}/protection/">${t('场所防护','Site protection')}</a><a href="/security/${lang}/">${t('全球安全动态','Security news')}</a><a id="language" href="/uas/${zh?'en':'zh'}/" lang="${zh?'en':'zh'}">🌐 ${zh?'English':'中文'}</a></nav></header><main><section class="hero"><p class="eyebrow">RAVEN / GLOBAL UAS ARCHIVE</p><h1>${title}</h1><p class="lead">${t('全球公开新闻、历史事件与航空目击报告。','Public news, historical incidents and aviation sighting reports worldwide.')}</p><p class="release">${t('已收录','Records')} <strong>${records.length.toLocaleString()}</strong> · <span id="updated">${archive.updatedAt?.slice(0,10)||''}</span></p></section><div id="error" role="alert" hidden></div><section id="detail" hidden></section><div id="browse"><section id="archive" class="search-panel" aria-label="${t('检索档案','Search archive')}"><label class="search-label" for="query">${t('搜索档案','Search the archive')}</label><input id="query" type="search" placeholder="${t('标题、地点、来源或记录编号','Headline, location, source or record ID')}" autocomplete="off"><div class="filters"><label>${t('国家及地区','Country / territory')}<select id="country"><option value="">${t('全部','All')}</option></select></label><label>${t('年份','Year')}<select id="year"><option value="">${t('全部','All')}</option></select></label><label>${t('事件类型','Incident type')}<select id="method"><option value="">${t('全部','All')}</option></select></label><label>${t('涉事主体','Actor')}<select id="actor"><option value="">${t('全部','All')}</option></select></label><label>${t('档案形式','Record scope')}<select id="kind"><option value="">${t('全部记录','All records')}</option><option value="event">${t('单一事件 / 目击报告','Single event / sighting')}</option><option value="aggregate">${t('时段汇总通报','Reporting-window summary')}</option><option value="report">${t('新闻及声明','News / statement')}</option></select></label><label>${t('信源','Source')}<select id="source"><option value="">${t('全部','All')}</option></select></label><label>${t('开始日期','From')}<input id="from" type="date"></label><label>${t('结束日期','To')}<input id="to" type="date"></label></div><div class="filter-actions"><button id="reset" type="button">${t('清除筛选','Clear filters')}</button><span id="result-count" role="status" aria-live="polite">${t('正在加载档案…','Loading archive…')}</span></div></section><section class="statistics"><div id="stats" class="stats"></div><div class="visuals"><section class="map-panel"><div class="panel-title"><h2>${t('全球国家级记录分布','Records by country')}</h2><span id="map-caption">${t('点击国家筛选','Select a country to filter')}</span></div><div id="map" aria-label="${t('全球国家事件统计地图','World country record map')}"></div><div id="country-list" class="country-list"></div></section><section class="chart-panel"><div class="panel-title"><h2>${t('收录数量','Archive counts')}</h2><select id="period" aria-label="${t('统计周期','Chart period')}"><option value="year">${t('年度','Yearly')}</option><option value="month">${t('月度','Monthly')}</option></select></div><div id="chart" class="chart"></div><p class="hint">${t('按事件日期统计；未注明事件日期的声明单独列出。汇总通报按记录计数。','Counts use event dates; statements without an event date are listed separately. Summary bulletins count as records.')}</p></section></div></section><section class="results"><div class="panel-title"><h2>${t('新闻与历史档案','News & historical archive')}</h2><label>${t('排序','Sort')} <select id="sort"><option value="newest">${t('最新在前','Newest first')}</option><option value="oldest">${t('最早在前','Oldest first')}</option></select></label></div><div id="records"></div><div class="pagination"><button id="prev">${t('上一页','Previous')}</button><span id="page" role="status"></span><button id="next">${t('下一页','Next')}</button></div></section></div><noscript>${t('启用 JavaScript 可搜索和筛选全部记录。','Enable JavaScript to search and filter the archive.')} <a href="/content/uas/${revision}/index.json">JSON</a></noscript></main><footer>RAVEN · ${t('新闻 · 事件事实 · 分类','News · Event facts · Classification')}<a href="/${lang}/">${t('返回主站','Main website')}</a></footer></body></html>`;
 for(const route of [`dist/uas/${lang}`,`dist/uas/${lang}/record`]){mkdirSync(route,{recursive:true});writeFileSync(route+'/index.html',html);}
}
const sitemap=readFileSync('dist/sitemap.xml','utf8');
writeFileSync('dist/sitemap.xml',sitemap.replace('</urlset>',['zh','en'].flatMap(l=>['','protection/'].map(p=>`<url><loc>https://www.ravenlong.com/uas/${l}/${p}</loc></url>`)).join('')+'</urlset>'));
console.log('UAS_BUILD',JSON.stringify(manifest));

function protectionGuide(cssFile) {
 const sections=[
 ['界定评估范围','谁对结果负责','先写清本次评估覆盖的场所、业务和时间。矿区日常生产、施工测绘和大型开放日涉及的人群、作业安排与中断成本各有不同，应分别记录。','由场所负责人批准范围和复审日期。公共安全经理组织评估，生产、工程、信息管理和承包商代表分别核实本部门的事实。运营负责人说明哪些工作可以延后，哪些服务需要持续提供。','一份有批准人、执行人和完成日期的评估任务书。'],
 ['核实飞行活动','把事实和判断分开','整理历史报告、获批作业、外部通报及员工目击记录。按发生时间归并同一事件的多份报告，保留每条记录的来源。报告时间与飞行时间分栏填写。','按已确认作业、疑似误入、可能违规、疑似蓄意活动和情况待核分类。将飞行行为、操作者身份和意图分开评定。目击者能说明看见了什么，意图判断还需要独立依据。','一份注明证据来源、核实状态和待查事项的事件清单。'],
 ['资产与业务影响','从业务部门确认后果','把人员、作业、信息、设施和对外服务列入同一份资产清单。为每一项指定业务负责人，记录受影响的人群、可容忍的中断时间及恢复所需资源。','把场景写成一句可核实的话。例如，施工区收到来源未明的飞行报告，现场主管暂停露天作业，下一班次的交接因此推迟。分别记录已发生的停工时长、可能的后续损失和需要核实的假设。','一张场景与业务影响对照表。每个后果都能找到负责确认的部门。'],
 ['现场核查与综合评定','从资料审查到现场确认','先核对场所边界、周边土地用途、公共活动和批准作业记录。现场走访时，由熟悉日常运行的员工说明实际作业与书面程序的差异。涉及外部场地或空域的问题交由相应管理方核实。','逐项比较现有安排与业务要求。检查夜班能否取得作业变更通知、外部联络信息是否有效、替班人员是否知道由谁批准复工。记录发现、证据、责任人和整改期限。','采用本单位风险分级标准，分别记录发生可能性、后果、现有安排及剩余风险。由相应权限的负责人决定接受、整改或补充调查。'],
 ['治理与资源','明确谁能作决定','把无人机事件纳入场所现有应急管理和业务连续性计划。写清值班、现场管理、公共安全、对外联络和管理层各自承担的工作，列出当班授权人与替补。','将预算分成日常管理、培训演练、专业服务和持续维护。立项时同时列出人员投入及年度费用，安排与应急部门、邻近单位和社区的定期沟通。','一份职责表、一份年度资源计划和经过验证的联络名册。'],
 ['合法飞行与社区沟通','让批准、变更和取消都有记录','测绘、工程验收、宣传拍摄等任务由委托部门登记。作业记录包含任务编号、时间、责任单位、联系人、许可依据和取消条件。变更与取消同步通知值班部门。','向承包商、访客和社区说明咨询渠道、场地使用条件及公开飞行规定。由合规人员核对主管机关发布的空域信息、地理限制和临时公告，在告示上注明更新时间。','一份当日飞行计划和一套可以直接用于入场说明的公众告知材料。'],
 ['实体防护与业务连续性','把工程需求交给资产负责人','由工程、运营及公共安全人员共同确认人员安全、隐私、信息保密与服务连续性要求。对涉及场地改造的事项，记录产权、维护责任、施工限制和对日常通行的影响。','由具备相应资质的专业人员评审工程方案，并核对消防、疏散、检修和无障碍要求。涉及邻近土地的事项与管理方协商，形成书面记录。','工程决策记录、验收责任表和运营部门认可的替代作业安排。'],
 ['技术需求与验收','把采购需求写成验收条件','先说明现有流程中哪项业务需求仍未满足，再确定是否需要技术投入。分别列出信息获取、记录留存、人工复核和对外移交的要求，写明数据访问、删除及审计责任。','采购前核验适用法规、使用权限、独立测试材料和供应商支持期限。验收由实际使用部门参与，记录试用环境、预期结果、实测结果和遗留问题。将培训、维护和退出成本计入总费用。','一份可追溯到业务需求的验收表，每项结论均附测试记录和签字。'],
 ['报告、决策与恢复','让每一次交接都有依据','接报人员记录事件时间、位置、信息来源、所见事实、人员情况和业务影响，并标明哪些信息仍待确认。值班负责人分配事件编号，按属地程序联系相关部门，保存原始材料及交接记录。','现场负责人按已批准的应急预案安排人员安全和作业调整。发现坠落物时保持距离，交由主管部门处置。恢复工作前，由授权人核实人员状态、作业条件和相关部门意见，向受影响班组传达复工范围。','同一事件编号下的首报、续报、决策记录和恢复通知。'],
 ['培训、演练与复审','验证改进是否生效','用同一场景分别测试白班、夜班与替班人员。记录从首次报告到负责人签收、作业决定传达到现场、恢复通知送达各班组的时间。对照场所批准的目标复盘。','将演练中出现的遗漏分配给具体岗位。整改完成后，由另一班组复测并附证据。场所布局、业务、法规或外部活动变化时，重新核对评估范围与剩余风险。','整改台账、复测结果和下一次管理评审日期。']
 ];
 const checks=[
 ['组织与规划','评估范围和批准人已确认','内外部联络人及替补已核实','预算、人员和复审日期已落实'],
 ['威胁与脆弱性','历史记录已去重并注明可信程度','资产和业务影响已经责任部门确认','现场核查完成，剩余风险已有书面决定'],
 ['飞行与公众沟通','承包商和内部飞行计划统一登记','临时变更可传达到当班人员','公众告知与属地公开规定一致'],
 ['工程与运行','工程需求已完成专业复核','通行、疏散及维护要求已验收','中断期间的替代安排已经验证'],
 ['技术与数据','采购理由和验收条件已经批准','使用权限和数据保存责任已核实','独立验证、培训及维护材料齐全'],
 ['响应与恢复','首报、续报和移交流程已演练','暂停与恢复作业的授权范围明确','外部协调和班次交接已测试','整改已复测并记录结果']
 ];
 const ids=['scope','evidence','impact','chapter-2','chapter-1','chapter-3','chapter-4','chapter-5','chapter-6','chapter-7'];
 const number=i=>String(i+1).padStart(2,'0');
 const sheet=checks.flatMap(([group,...items])=>items.map(item=>[group,item]));
 const render=(start,end)=>sections.slice(start,end).map(([title,sub,a,b,out],k)=>`<article id="${ids[k+start]}"><div><small>${number(k+start)}</small><h3>${title}</h3></div><div><strong>${sub}</strong><p>${a}</p><p>${b}</p><aside><b>交付记录</b>${out}</aside></div></article>`).join('');
 const sources=["https://www.npsa.gov.uk/building-protection/uncrewed-aerial-systems/cuas-assessing-threat-and-vulnerability","https://www.npsa.gov.uk/building-protection/uncrewed-aerial-systems/countering-threats-unmanned-aerial-systems-making-your-site-ready"];
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>无人机威胁与场所防护 | RAVEN</title><link rel="stylesheet" href="/assets/${cssFile}"><style>
 main{max-width:1260px}.hero{margin-bottom:0}.hero .lead{max-width:760px;line-height:1.85}.hero a,.refs a{display:inline-block;padding:10px 0;margin-right:22px;border-bottom:1px solid var(--red)}.layout{display:grid;grid-template-columns:225px minmax(0,1fr);gap:6%;align-items:start}.toc{position:sticky;top:16px;padding-top:26px;max-height:95vh;overflow:auto}.toc a{display:block;padding:7px 0;color:#c9cbd0;font-size:14px}.toc a:hover,.toc a.active{color:#fff;text-decoration:underline;text-decoration-color:var(--red);text-underline-offset:5px}small,.toc span{font:600 12px monospace;color:var(--red);letter-spacing:.1em;margin-right:12px}.paper{min-width:0}.part{padding:44px 0 22px;border-bottom:1px solid #666}.part h2{font-size:clamp(26px,3vw,40px);letter-spacing:-.03em}.paper p{line-height:1.9;color:#c2c5cb;margin:12px 0}.paper .eyebrow{color:var(--red)}article{display:grid;grid-template-columns:25% 1fr;gap:5%;padding:32px 0;border-bottom:1px solid var(--line)}article h3{font-size:19px}article strong{font-size:18px}article aside,.note{border-left:2px solid var(--red);padding:14px 18px;background:var(--panel);font-size:15px;line-height:1.75}aside b{display:block;color:var(--muted);font-size:13px;margin-bottom:5px}.paper>*{scroll-margin-top:14px}.sheet{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:20px 0}.sheet section{background:var(--panel);border:1px solid var(--line);padding:18px}.sheet h3{font-size:18px;margin-top:0}.sheet label{display:flex;align-items:flex-start;gap:10px;padding:10px 0;font-size:15px;cursor:pointer;border-top:1px solid var(--line)}.sheet input{flex:none;min-height:0;width:18px;height:18px;accent-color:#ba3030;margin:3px 0}.tools{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:18px 0}.tools output{margin-right:auto;font-weight:bold}progress{width:100%;height:7px;accent-color:var(--red)}.refs{padding:24px 0 44px}.refs a{font-size:15px}.top nav{align-items:center;gap:12px}.record{margin:22px 0 4px}.record summary{cursor:pointer;font-weight:bold;line-height:2;padding:12px 16px;background:var(--panel)}dl{margin:0}dt{font-weight:bold;padding-top:12px}dd{margin:4px 0 0;color:var(--muted);padding-bottom:12px;border-bottom:1px solid var(--line)}
 @media(max-width:900px){.layout{display:block}.toc{position:static;display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;max-height:none}.toc .eyebrow{grid-column:1/-1}.toc a{font-size:13px}.toc span{margin-right:5px}.sheet{grid-template-columns:1fr}article{display:block}article h3{margin:4px 0 14px;font-size:22px}.top{flex-wrap:wrap;gap:12px}.hero a{margin-right:12px;font-size:14px}.paper p{line-height:1.85}.tools output{width:100%}}
 @media print{.top,.toc,.hero a,button,footer,progress{display:none!important}.layout,article,.sheet{display:block}.sheet section,article{break-inside:avoid}*{color:black!important;background:white!important}main{padding:0}}
 </style></head><body id="top"><header class="top"><a class="brand" href="/zh/">RAVEN</a><nav><a href="/uas/zh/">事件档案</a><a href="/uas/en/protection/">English</a></nav></header>
 <main><section class="hero"><p class="eyebrow">RAVEN / C-UAS KNOWLEDGE</p><h1>无人机威胁与场所防护</h1><p class="lead">一架无人机出现在作业区上空。谁能核实这次飞行？谁有权调整作业？复工时，各班组依据哪一份通知？这份指南把三个问题落实到评估记录、岗位职责和现场演练中。</p><a href="#assessment">威胁与脆弱性评估 ↓</a><a href="#readiness">场所准备 ↓</a><a href="#checklist">自查清单 ↓</a></section>
 <div class="layout"><aside class="toc" aria-label="章节导航"><p class="eyebrow">CONTENTS</p>${sections.map(([title],i)=>`<a href="#${ids[i]}"><span>${number(i)}</span>${title}</a>`).join('')}<a href="#checklist">附录　场所准备清单</a><a href="#references">英文原文</a></aside>
 <div class="paper"><section class="part" id="assessment"><small>01 / ASSESSMENT</small><h2>威胁与脆弱性评估</h2><p>无人机系统（UAS）包括飞行器、地面控制设备和通信链路。评估时，先确定飞行活动可能影响哪些业务，再检查场所现有安排能否满足人员安全和持续运营要求。</p>
 <svg viewBox="0 0 600 100" width="100%" role="img" aria-label="UAS components"><g fill="none" stroke="currentColor"><rect x="10" y="20" width="170" height="60" rx="5"/><rect x="420" y="20" width="170" height="60" rx="5"/><path d="M180 50H420 M190 42L180 50L190 58 M410 42L420 50L410 58"/></g><g fill="currentColor" text-anchor="middle" font-size="18"><text x="95" y="55">飞行器 UAV</text><text x="300" y="40">通信链路</text><text x="505" y="55">地面控制站 GCS</text></g></svg><details class="record"><summary>术语与评估口径</summary><dl><dt>威胁</dt><dd>可能造成损害的行为或事件。日常航拍、违规使用和蓄意干扰需要分别核实。</dd><dt>脆弱性</dt><dd>在具体场景下，现有安排与保护要求之间的差距。</dd><dt>后果与剩余风险</dt><dd>后果描述人员、信息和业务可能受到的影响。剩余风险是现有措施实施后仍需由负责人决定如何处理的风险。</dd></dl></details></section>
 ${render(0,4)}
 <details class="record"><summary>评估记录示例 · 测绘作业临时改期</summary><dl><dt>已知事实</dt><dd>项目部把测绘任务由上午改至下午。现场值班表仍保留上午的安排。</dd><dt>业务影响</dt><dd>接班人员需要重新核实任务，可能推迟作业交接。实际延误由现场主管记录。</dd><dt>核查与整改</dt><dd>核对变更单、当班登记和签收时间。由工程部门同步更新任务记录，值班负责人核对并签收。</dd><dt>复测标准</dt><dd>下一次变更后，工程部门和接班人员能独立说出相同的任务编号、时间及联系人。</dd></dl></details>
 <section class="part" id="readiness"><small>02 / SITE READINESS</small><h2>场所准备</h2><p>每项准备工作都应有负责人、完成期限和验收证据。以一次班次交接为起点，检查信息能否从任务发起人完整传到现场，再由现场反馈给决策人。</p></section>
 ${render(4,10)}
 <details class="record"><summary>事件首报与复工记录模板</summary><dl><dt>首报</dt><dd>事件编号、发生时间及所在时区、接报时间、地点、报告人、所见事实、人员情况、业务影响、待核事项。</dd><dt>续报</dt><dd>更新时间、核实渠道、新增事实、决策人、决定内容、通知对象和签收时间。</dd><dt>复工与归档</dt><dd>恢复条件、核实人、批准时间、恢复范围、各班组签收情况、附件编号、整改责任人与复测日期。</dd></dl></details>
 <section class="part" id="checklist"><small>03 / FIELD CHECKLIST</small><h2>场所准备自查清单</h2><p id="storage">勾选已有记录支持的项目。进度仅保存在当前浏览器，完成数量仅用于跟踪工作。</p><div class="tools"><output aria-live="polite">已完成 0 / ${sheet.length}</output><button id="export">导出清单 CSV</button><button id="print">打印</button><button id="clear">重置</button></div><progress value="0" max="${sheet.length}" aria-label="清单完成进度"></progress>
 <div class="sheet">${checks.map(([title,...items])=>`<section><h3>${title}</h3>${items.map(x=>`<label><input type="checkbox">${x}</label>`).join('')}</section>`).join('')}</div></section>
 <section class="refs" id="references"><h3>英文原文</h3><p>本页为 RAVEN 中文实务指南。评估示例、记录模板及自查清单由本站编写。原指南的监管背景为英国，项目审批与报告要求以所在地主管部门规定为准。</p><a href="${sources[0]}" target="_blank" rel="noopener">威胁与脆弱性评估 ↗</a><a href="${sources[1]}" target="_blank" rel="noopener">场所准备指南 ↗</a></section></div></div></main><footer><a href="#top">RAVEN　返回顶部 ↑</a></footer>
 <script>
 const boxes=Array.from(document.querySelectorAll('.sheet input')),key='raven:uas:readiness:1',rows=${JSON.stringify(sheet)};
 const el=id=>document.getElementById(id);
 function refresh(){
 const count=boxes.filter(x=>x.checked).length;
 document.querySelector('output').textContent='已完成 '+count+' / '+boxes.length;
 document.querySelector('progress').value=count;
 }
 function save(){refresh();try{localStorage.setItem(key,JSON.stringify(boxes.map(x=>x.checked)))}catch{el('storage').textContent='当前浏览器无法保存进度，请在离开前导出清单。'}}
 try{const saved=JSON.parse(localStorage.getItem(key));boxes.forEach((x,i)=>x.checked=saved?.[i]===true)}catch{}
 refresh();boxes.forEach(x=>x.onchange=save);
 el('clear').onclick=()=>{if(confirm('清除当前浏览器保存的全部勾选记录？')){boxes.forEach(x=>x.checked=false);save()}};
 el('print').onclick=()=>window.print();
 el('export').onclick=()=>{
 const data=[['类别','检查项目','状态','负责人','完成期限','证据编号','复测结果'],...rows.map(([g,t],i)=>[g,t,boxes[i].checked?'已完成':'待核实','','','',''])];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\\ufeff'+data.map(r=>r.join(',')).join('\\r\\n')],{type:'text/csv;charset=utf-8'}));a.download='RAVEN-UAS-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
 const links=document.querySelectorAll('.toc a');
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)links.forEach(l=>l.classList.toggle('active',l.hash==='#'+e.target.id))}),{rootMargin:'0px 0px -65% 0px'});links.forEach(l=>observer.observe(el(l.hash.slice(1))))}
 </script></body></html>`;
}
