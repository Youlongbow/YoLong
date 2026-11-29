// RAVEN careers dated update. Public job metadata only. Preserve all prior records.
const fs=require('node:fs'), path=require('node:path');
const updates=[
  {
    "title": "全球安全顾问 · Global Security Advisor — INSO",
    "category": "ngo",
    "region": "荷兰",
    "employerType": "国际组织／NGO",
    "deadline": "2026-12-04",
    "aliases": [
      "global security advisor",
      "全球安全顾问"
    ],
    "employer": [
      "inso",
      "international ngo safety"
    ],
    "place": [
      "netherlands",
      "荷兰",
      "海牙",
      "the hague"
    ],
    "url": "https://unglobaljobs.com/jobs/reliefweb/4238282",
    "body": "雇主、地点：国际非政府组织安全机构（INSO）；荷兰海牙。总部岗位。2026年11月13日发布，12月4日截止。\n<b>岗位职责</b>\n• 协助各国办公室落实全球安全、危机管理和组织风险管理制度。\n• 识别安全管理能力缺口，协同国家管理层和培训负责人制定改进措施。\n• 协调危机管理团队的工作及组织层面的应急准备。\n<b>任职要求</b>\n• 至少5年人道主义安全管理经验，其中至少3年直接支持不安全或冲突后环境中的一线非政府组织。\n<b>招聘公告与申请入口</b>\n[查看INSO招聘列表](https://ngosafety.org/our-vacancies/)\n[查看岗位详情](https://unglobaljobs.com/jobs/reliefweb/4238282)"
  },
  {
    "title": "安全官 · Security Officer (LICA-8) — UNOPS",
    "category": "ngo",
    "region": "缅甸",
    "employerType": "国际组织／NGO",
    "deadline": "2026-12-01",
    "aliases": [
      "security officer",
      "安全官"
    ],
    "employer": [
      "unops",
      "联合国项目事务署"
    ],
    "place": [
      "yangon",
      "仰光",
      "缅甸",
      "myanmar"
    ],
    "url": "https://careers.unops.org/careersmarketplace/JobDetail/Security-Officer/5147",
    "body": "雇主、地点：联合国项目事务署（UNOPS）；缅甸仰光。LICA-8，本地招聘合同。2026年11月17日发布，12月1日截止。\n<b>岗位职责</b>\n• 支持安全风险评估与缓解计划，将安全要求纳入项目计划、预算和实施。\n• 协助制定及审查办公室安全计划、业务连续性和应急安排。\n• 与UNDSS协调，开展事件报告、员工安全培训和应急演练。\n<b>任职要求</b>\n• 具备安全管理、执法或军队相关工作经验；英语和缅甸语流利。\n• 本地招聘岗位，具体学历及经验年限见官方公告。\n<b>招聘公告与申请入口</b>\n[UNOPS招聘公告](https://careers.unops.org/careersmarketplace/JobDetail/Security-Officer/5147)\n[岗位详情备查](https://www.impactpool.org/jobs/1248300)"
  },
  {
    "title": "国家安全经理 · Country Security Manager — Acted",
    "category": "ngo",
    "region": "叙利亚",
    "employerType": "国际组织／NGO",
    "aliases": [
      "country security manager",
      "国家安全经理"
    ],
    "employer": [
      "acted"
    ],
    "place": [
      "syria",
      "damascus",
      "叙利亚",
      "大马士革"
    ],
    "url": "https://www.acted.org/en/jobs/syria-country-security-manager-damascus/",
    "body": "雇主、地点：Acted；叙利亚大马士革。6个月固定期限合同，计划2027年1月到岗。官网列为开放岗位，具体截止日期见申请入口。\n<b>岗位职责</b>\n• 监督机构办公场所和项目点的日常安全管理。\n• 持续监测并评估所在国安全形势，审查和实施机构安全管理制度及程序。\n<b>任职要求</b>\n• 详细学历、语言和经验条件以雇主岗位公告为准。\n<b>招聘公告与申请入口</b>\n[Acted官方岗位](https://www.acted.org/en/jobs/syria-country-security-manager-damascus/)"
  },
  {
    "title": "高级人道主义准入与安全经理 · Senior Humanitarian Access, Safety & Security Manager — IRC",
    "category": "ngo",
    "region": "乌克兰",
    "employerType": "国际组织／NGO",
    "deadline": "2026-12-09",
    "aliases": [
      "senior humanitarian access",
      "高级人道主义"
    ],
    "employer": [
      "irc",
      "international rescue committee",
      "国际救援委员会"
    ],
    "place": [
      "dnipro",
      "第聂伯罗",
      "乌克兰",
      "ukraine"
    ],
    "url": "https://unjobs.org/vacancies/1795582947791",
    "body": "雇主、地点：国际救援委员会（IRC）；乌克兰第聂伯罗。2026年11月24日发布。招聘平台所列截止日期不一致（12月9日或12月24日），请以雇主申请页面为准，建议在较早日期前投递。\n<b>岗位职责</b>\n• 支持各项目地点安全、有效地开展人道主义服务。\n• 协助高级安全协调员落实组织风险管理要求、员工安全措施和人道主义准入工作。\n• 根据需要代理高级协调员职责。\n<b>任职要求</b>\n• 学历、经验与语言要求以招聘公告完整条款为准。\n<b>招聘公告与申请入口</b>\n[查看招聘详情](https://unjobs.org/vacancies/1795582947791)\n[IRC招聘门户](https://careers.rescue.org/)"
  },
  {
    "title": "安全联络员 · Security Focal Point — CTG",
    "category": "ngo",
    "region": "全球",
    "employerType": "国际组织／NGO",
    "deadline": "2026-12-31",
    "aliases": [
      "security focal point",
      "安全联络员"
    ],
    "employer": [
      "ctg",
      "committed to good"
    ],
    "place": [
      "worldwide",
      "全球",
      "vac-78740"
    ],
    "url": "https://unjobs.org/vacancies/1794413237172",
    "body": "雇主：Committed To Good（CTG）；职位编号VAC-78740。公告地点为全球，具体派驻地点由雇主确认。1个岗位；12月31日截止，计划2027年1月1日到岗。\n<b>岗位职责</b>\n• 在区域协调员监督下承担安全联络职责，支持项目安全管理及信息协调。\n<b>任职要求</b>\n• 岗位具体学历、工作年限及语言条件以完整职务说明为准。\n<b>招聘公告与申请入口</b>\n[查看职位公告及申请入口](https://unjobs.org/vacancies/1794413237172)"
  },
  {
    "title": "海外安保管理 · 洛阳钼业（CMOC）",
    "category": "corp",
    "region": "中资企业海外",
    "employerType": "中资企业",
    "aliases": [
      "海外安保",
      "驻外安保",
      "安全管理"
    ],
    "employer": [
      "洛阳钼业",
      "cmoc"
    ],
    "place": [
      "刚果",
      "drc",
      "congo"
    ],
    "url": "https://www.ruyuejian.com/job/0777c15e-78ea-4142-bda9-848de8342857",
    "body": "雇主、地点：洛阳钼业；刚果民主共和国。招聘平台于2026年11月28日更新，薪资面议，未列截止日期；公告是否仍接受申请以雇主回复为准。\n<b>岗位方向</b>\n• 驻外安保管理人员；驻外安保教官。\n<b>任职要求</b>\n• 管理岗位面向自主择业军转干部或逐月领取退役金人员，能接受长期驻外；有部队军政主官经历优先。\n• 教官岗位要求服役5年以上，公告对优秀人员设有例外；有班长或骨干工作经历。\n<b>招聘公告与申请入口</b>\n[查看招聘平台职位](https://www.ruyuejian.com/job/0777c15e-78ea-4142-bda9-848de8342857)"
  },
  {
    "title": "安保分管领导 · 安哥拉香港城",
    "category": "corp",
    "region": "中资企业海外",
    "employerType": "中资企业",
    "aliases": [
      "安保分管领导",
      "安保经理"
    ],
    "employer": [
      "香港城",
      "g.j.liu",
      "安哥拉香港城"
    ],
    "place": [
      "安哥拉",
      "angola",
      "罗安达"
    ],
    "url": "https://www.wpinjobs.com/jobs/jobs-show-128683-.htm",
    "body": "雇主、地点：G.J.LIU（安哥拉香港城商业项目）；安哥拉。招聘平台11月2日公布，月薪10,000–13,000元，6人，全职；公告未列截止日期。\n<b>岗位职责</b>\n• 负责商业园区日常安保管理、属地团队招募培训、排班、检查及突发事件协调。\n<b>任职要求</b>\n• 2年以上安保管理相关经验，能独立管理本地保安团队；基础葡语能力、海外安保经验优先。\n• 公告列有食宿、带薪年假及工作签证协助。\n<b>招聘公告与申请入口</b>\n[查看招聘平台职位](https://www.wpinjobs.com/jobs/jobs-show-128683-.htm)"
  }
];
const root=['.','src','src/src'].find(p=>fs.existsSync(path.join(p,'jobs.json'))&&fs.existsSync(path.join(p,'index.html')));
if(!root)throw Error('Original careers source missing');
const file=path.join(root,'jobs.json'),old=JSON.parse(fs.readFileSync(file,'utf8'));
if(!Array.isArray(old)||old.length<205)throw Error('Original records missing');
const norm=s=>String(s||'').toLowerCase().normalize('NFKC').replace(/\s+/g,' ');
const contains=(s,words)=>words.some(w=>s.includes(norm(w)));
const cats=[...new Set(old.map(j=>j.category))],regions=[...new Set(old.map(j=>j.region).filter(Boolean))],types=[...new Set(old.map(j=>j.employerType).filter(Boolean))];
const choose=(arr,regex,fallback)=>arr.find(v=>regex.test(v))||fallback;
let id=Math.max(...old.map(j=>Number(j.id)||0)), added=0,updated=0;
const fresh=[],used=new Set();
for(const j of updates){
 const matches=old.filter(o=>!used.has(o.id)&&(norm(o.body).includes(norm(j.url))||(contains(norm(o.title),j.aliases)&&contains(norm(o.title+' '+o.body),j.employer)&&contains(norm(o.title+' '+o.body),j.place))));
 const prior=matches[0],category=j.category==='corp'?choose(cats,/企业安全管理/,'企业安全管理'):choose(cats,/联合国与国际机构|国际组织|人道|NGO/i,'联合国与国际机构');
 const region=prior?.region|| (j.category==='corp'?choose(regions,/中资企业海外/,'中资企业海外'):choose(regions,/国际组织|国际机构|海外国际/,'国际组织／海外'));
 const employerType=prior?.employerType||(j.category==='corp'?choose(types,/中资企业|民营|股份制/,'中资企业'):choose(types,/国际组织|NGO|人道/i,'国际组织／NGO'));
 const row={...prior,id:prior?.id??++id,title:j.title,category,region,employerType,body:j.body,closed:false,...(j.deadline?{closingDate:j.deadline}:{}),updatedDate:'2026-11-30'};
 fresh.push(row);if(prior){used.add(prior.id);updated++}else added++;
}
const merged=[...fresh,...old.filter(j=>!used.has(j.id))];
if(merged.length!==old.length+added||new Set(merged.map(j=>j.id)).size!==merged.length)throw Error('Merge invariant failed');
for(const j of merged){if(j.closingDate&&j.closingDate<'2026-11-30')j.closed=true;}
fs.writeFileSync(file,JSON.stringify(merged,null,2)+'\n');
const html=path.join(root,'index.html');let page=fs.readFileSync(html,'utf8');page=page.replace(/\d+ 条职位信息 · \d+ 个专业方向/,merged.length+' 条职位信息 · '+new Set(merged.map(j=>j.category)).size+' 个专业方向');fs.writeFileSync(html,page);
fs.mkdirSync('dist',{recursive:true});for(const f of ['app.js','index.html','jobs.json','style.css'])fs.copyFileSync(path.join(root,f),path.join('dist',f));
console.log('RAVEN_CAREERS_MERGE '+JSON.stringify({previous:old.length,added,updated,total:merged.length,categories:[...new Set(merged.map(j=>j.category))]}));
