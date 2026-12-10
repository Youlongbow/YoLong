#!/usr/bin/env node
// RAVEN bilingual security event ingest. Intended to run in GitHub Actions.
import { existsSync, readFileSync, readdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import {canonicalUrl} from './candidate-identity.mjs';

const started=Date.now();
const gate=process.env.RAVEN_EDITOR_GATE?JSON.parse(readFileSync(process.env.RAVEN_EDITOR_GATE,'utf8')):null;
const inbox='content/inbox';
const paths={zh:'content/security-zh.json',en:'content/security-en.json'};
const archives=Object.fromEntries(Object.entries(paths).map(([lang,path])=>[lang,JSON.parse(readFileSync(path,'utf8'))]));
const oldSlugs=new Set(archives.en.events.map(e=>e.slug));
const oldCounts=Object.fromEntries(Object.entries(archives).map(([lang,archive])=>[lang,archive.events.length]));
const filenames=existsSync(inbox)?readdirSync(inbox).filter(x=>/\.json$/i.test(x)).sort():[];
const seen=new Set();
let changed=0;
const accepted=[], rejected=[];
const acceptedRecords=[];
const claimed=new Map();
for(const record of archives.en.events)for(const id of record.candidateIds||[])claimed.set(id,record.slug);
const donePath='content/collector/processed.json';
const pendingPath='content/collector/pending.json';
const done=new Set(existsSync(donePath)?JSON.parse(readFileSync(donePath,'utf8')):[]);
const pending=new Set(existsSync(pendingPath)?JSON.parse(readFileSync(pendingPath,'utf8')).map(x=>x.id):[]);
const bad=(message)=>{throw new Error(message)};
const allowedCategories=new Set(['personnel','energy','maritime','transport','regulatory','security']);
const dateOK=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const clean=v=>String(v??'').trim();
const sourcePattern=/https?:\/\/[^\s\])>]+/g;
function validSource(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')&&u.pathname!=='/';}catch{return false;}}

for(const filename of filenames){
 try {
 const staged={};
 const event=JSON.parse(readFileSync(join(inbox,filename),'utf8'));
 if(gate&&gate[filename]?.allowed!==true)bad(filename+': '+(gate[filename]?.reason||'Missing editorial gate result'));
 const id=clean(event.slug);
 const ids=event.candidateIds??[];
 if(!Array.isArray(ids)||ids.some(x=>typeof x!=='string'||!(/^[a-f0-9]{24}$/).test(x)||(!pending.has(x)&&!done.has(x))))bad(filename+': invalid or unknown candidateIds');
 if(ids.some(x=>claimed.has(x)&&claimed.get(x)!==id))bad(filename+': candidate already linked to another event');
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))bad(filename+': slug must be lowercase URL-safe');
 if(seen.has(id))bad('Duplicate incoming slug: '+id);
 if(!dateOK(event.date))bad(id+': publication date must be YYYY-MM-DD');
 if(!allowedCategories.has(event.category))bad(id+': category invalid');
 if(event.incidentTypes!==undefined&&(!Array.isArray(event.incidentTypes)||event.incidentTypes.some(t=>t!=='drone-attack')))bad(id+': invalid incidentTypes');
 if(!event.zh||!event.en)bad(id+': bilingual content required');
 for(const lang of ['zh','en']){
  const payload=event[lang];
  for(const key of ['title','summary','body','region']){
   if(!clean(payload[key]))bad(id+': '+lang+'.'+key+' required');
  }
  if(clean(payload.title).length<12||clean(payload.body).length<90)bad(id+': '+lang+' content too short');
  // Prevent excerpt-only and fragmentary machine translations from reaching either archive.
  // The historical auto-* records are retained, but any revised submission must be edited.
  const titleText=clean(payload.title), summaryText=clean(payload.summary), bodyText=clean(payload.body);
  if(/[,，、:：;；]$/.test(titleText)||/^(?:新闻|NewsFeed|Breaking)\s*$/i.test(titleText))bad(id+': '+lang+' incomplete headline');
  if(summaryText.length<35||bodyText.length<(lang==='zh'?180:240)||bodyText===summaryText||bodyText===titleText)bad(id+': '+lang+' unedited news excerpt, full bilingual brief required');
  if(/(?:^|\n)\s*(?:NewsFeed|新闻)\s*(?:\n|$)/i.test(bodyText))bad(id+': '+lang+' source-page boilerplate present');
  if(payload.sourceUrls!==undefined&&(!Array.isArray(payload.sourceUrls)||payload.sourceUrls.some(u=>typeof u!=='string'||!validSource(u))))bad(id+': '+lang+' invalid sourceUrls');
  const urls=[...(clean(payload.body).match(sourcePattern)||[]),...(payload.sourceUrls||[])];
  if(!urls.some(validSource))bad(id+': '+lang+' at least one HTTPS source required');
  const articleUrls=[...new Set(urls.filter(validSource))];
  if(payload.eventDate && (!dateOK(payload.eventDate)||payload.eventDate>event.date))bad(id+': '+lang+' invalid eventDate');
  const body={slug:id,date:event.date,region:clean(payload.region),category:event.category,title:clean(payload.title),summary:clean(payload.summary),body:clean(payload.body)};
  if(payload.eventDate)body.eventDate=payload.eventDate;
  if(event.incidentTypes)body.incidentTypes=[...new Set(event.incidentTypes)];
  body.sourceUrls=articleUrls;
  if(ids.length)body.candidateIds=[...new Set([...(archives[lang].events.find(e=>e.slug===id)?.candidateIds||[]),...ids])];
  staged[lang]=body;
 }
 if((staged.zh.eventDate||'')!==(staged.en.eventDate||''))bad(id+': eventDate mismatch');
 if(event.editorial&&JSON.stringify([...staged.zh.sourceUrls].sort())!==JSON.stringify([...staged.en.sourceUrls].sort()))bad(id+': bilingual source mismatch');
 if(event.editorial){
  for(const prior of archives.en.events){
   if(prior.slug!==id&&prior.date===event.date&&(prior.sourceUrls||[]).some(u=>staged.en.sourceUrls.some(v=>canonicalUrl(u)===canonicalUrl(v))))bad(id+': source already published under '+prior.slug);
  }
 }
 for(const lang of ['zh','en']){
  const body=staged[lang];
  const prior=archives[lang].events.find(e=>e.slug===id);
  if(prior && prior.date>event.date)bad(id+': stale update');
  if(prior?.eventDate){
   if(body.eventDate&&body.eventDate!==prior.eventDate)bad(id+': original eventDate changed');
   body.eventDate=prior.eventDate;
  }
  if(prior?.sourceUrls||body.sourceUrls)body.sourceUrls=[...new Set([...(prior?.sourceUrls||[]),...(body.sourceUrls||[])])];
 }
 if((staged.zh.eventDate||'')!==(staged.en.eventDate||''))bad(id+': historical eventDate mismatch');
 const zhIds=[...new Set(staged.zh.candidateIds||archives.zh.events.find(e=>e.slug===id)?.candidateIds||[])].sort();
 const enIds=[...new Set(staged.en.candidateIds||archives.en.events.find(e=>e.slug===id)?.candidateIds||[])].sort();
 if(JSON.stringify(zhIds)!==JSON.stringify(enIds))bad(id+': bilingual candidate provenance mismatch');
 for(const lang of ['zh','en']){
  const body=staged[lang];
  const list=archives[lang].events;
  const index=list.findIndex(e=>e.slug===id);
  if(index>=0)list[index]={...list[index],...body};
  else list.push(body);
 }
 seen.add(id);
 accepted.push(filename);
 acceptedRecords.push({slug:id,candidateIds:ids,editorial:event.editorial??null,submission:gate?.[filename]??null,update:archives.en.events.some(e=>e.slug===id)&&oldSlugs.has(id)});
 for(const candidate of ids){done.add(candidate);claimed.set(candidate,id);}
 changed++;
 } catch(error){ rejected.push({filename,error:String(error.message||error)}); console.error('Rejected '+filename+': '+error.message); }
}
// Preserve rejected drafts for diagnosis while releasing their candidate IDs.
if(rejected.length){
 const {mkdirSync,renameSync}=await import('node:fs');
 const quarantine='content/collector/rejected';
 mkdirSync(quarantine,{recursive:true});
 for(const item of rejected){
  const stamp=Date.now()+'-'+item.filename;
  renameSync(join(inbox,item.filename),join(quarantine,stamp));
  writeFileSync(join(quarantine,stamp+'.reason.json'),JSON.stringify({error:item.error,at:new Date().toISOString()},null,2)+'\n');
 }
}

const editorialHeading=/^(?:<b>)?(?:运营研判|风险研判|战略研判|独立研判|独立分析|分析与判断|分析判断|影响分析|研判与行动|研判|行动参考|行动重点|行动建议|运营准备|运营影响与准备|运营影响与管理动作|运营建议与可检验指标|准备措施|管理行动|管理层决策|经营影响与决策含义|后续检验指标|后续观察指标|后续指标|可检验指标|商业传导|背景与判断|分析|Operational assessment|Assessment|Analysis and judgment|Analysis|Action reference|Actions|Preparations|Operational implications and preparations|Follow-up)(?:<\/b>)?\s*[:：｜|]/i;
const factualHeading=/^(?:<b>)?(?:事实与来源|事实摘要|事实|事件简报|事件与进展|Facts and attribution|Reported facts|Facts|Brief)(?:<\/b>)?\s*[:：｜|]\s*/i;
let cleanedRecords=0;
for(const archive of Object.values(archives))for(const record of archive.events){
 const original=record.body;
 const next=original.split(/\n\s*\n/).map(p=>p.trim().replace(editorialHeading,'').replace(factualHeading,'').trim()).filter(Boolean).join('\n\n').trim();
 if(next && next!==original){
  const links=[...new Set([...(record.sourceUrls||[]),...(original.match(sourcePattern)||[]).filter(validSource)])];
  if(links.length)record.sourceUrls=links;
  record.body=next;
  cleanedRecords++;
 }
}

if(!accepted.length&&!cleanedRecords){console.log(JSON.stringify({processedFiles:0,rejected,acceptedRecords,elapsedMs:Date.now()-started,inputFiles:filenames.length}));process.exit(0)}
for(const lang of ['zh','en']){
 const a=archives[lang];
 a.events.sort((x,y)=>y.date.localeCompare(x.date)||x.slug.localeCompare(y.slug));
 a.total=a.events.length;
 a.snapshotDate=new Date().toISOString().slice(0,10);
 const bySlug=new Map();
 for(const record of a.events){
  if(bySlug.has(record.slug))bad('Duplicate '+lang+' archive slug '+record.slug);
  bySlug.set(record.slug,record);
 }
}
const zh=archives.zh.events,en=archives.en.events;
if(zh.length!==en.length)bad('Bilingual archive size mismatch');
for(let i=0;i<zh.length;i++)if(zh[i].slug!==en[i].slug||zh[i].date!==en[i].date)bad('Bilingual order/date mismatch '+i);
if(zh.length<oldCounts.zh||en.length<oldCounts.en)bad('Archive would lose records');
for(const [lang,path] of Object.entries(paths))writeFileSync(path,JSON.stringify(archives[lang],null,2)+'\n');
if(existsSync(donePath)||done.size)writeFileSync(donePath,JSON.stringify([...done].sort(),null,2)+'\n');
for(const filename of accepted)unlinkSync(join(inbox,filename));
console.log(JSON.stringify({processedFiles:accepted.length,rejected,bilingualEventRecords:zh.length,originalCount:oldCounts.zh,updated:changed,cleanedRecords,acceptedRecords,elapsedMs:Date.now()-started,inputFiles:filenames.length}));
