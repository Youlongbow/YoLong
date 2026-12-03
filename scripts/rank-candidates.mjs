import {droneAttackLead} from '../assets/security-topics.mjs';
import {canonicalUrl,eventSignals} from './candidate-identity.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const root='content/collector/';
const pending=JSON.parse(readFileSync(root+'pending.json','utf8'));
const done=new Set(JSON.parse(readFileSync(root+'processed.json','utf8')));
const rules=[
 ['priority-project',45,/simandou|simfer|bwcs|chagai|nok kundi|saindak|reko diq/i],
 ['personnel-security',35,/kidnap|abduct|hostage|enlèvement|otage|secuestro|绑架|劫持|拘禁/i],
 ['violent-incident',30,/attack|ambush|explosion|killed|袭击|爆炸/i],
 ['operational-disruption',25,/strike|blockade|shutdown|sabotage|closure|disruption|grève|manifestation|bloqueo|huelga|封路|停工|罢工|停产/i],
 ['industry',12,/\b(mining|mines?|pipeline|oil|gas|ports?|railway|shipping|construction|solar|power plant|refinery|raffinerie|pétrole|gaz|chantier)\b|矿业|油气|港口|铁路|光伏|施工/iu],
 ['chinese-interest',25,/chinese|china|中国|中资/i],
 ['commentary',-15,/opinion|editorial|analysis|forecast|outlook/i],
 ['jobs',-30,/vacancy|job opening|careers|recruitment/i]
];
const archiveLinks=new Map();
const archivePath='content/security-en.json';
if(existsSync(archivePath)){
 const archive=JSON.parse(readFileSync(archivePath,'utf8'));
 for(const event of archive.events||[])for(const id of event.candidateIds||[])archiveLinks.set(id,{slug:event.slug,date:event.date});
}
const now=Date.now();
const handoff=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):null;
const provenance={collectionRunId:handoff?.run_id??null,trialId:handoff?.trial_id??null,collectionObservedAt:handoff?.observed_at??null,collectionComplete:handoff?.collection_complete??null};
const inboxIds=new Set();
const {readdirSync,unlinkSync}=await import('node:fs');
for(const name of readdirSync('content/inbox').filter(n=>n.endsWith('.json'))){
 try{for(const id of JSON.parse(readFileSync('content/inbox/'+name,'utf8')).candidateIds||[])inboxIds.add(id)}catch{}
}
// Source type is a triage signal, not verification of the underlying claim.
const sourceRegistry=[
 {domain:'reuters.com',type:'wire',score:9},
 {domain:'apnews.com',type:'wire',score:9},
 {domain:'un.org',type:'institutional',score:8},
 {domain:'reliefweb.int',type:'aggregator',score:5},
 {domain:'riotinto.com',type:'company-primary',score:8},
 {domain:'acleddata.com',type:'research',score:8},
 {domain:'who.int',type:'institutional',score:8},
 {domain:'imo.org',type:'institutional',score:8},
 {domain:'worldbank.org',type:'institutional',score:8},
 {domain:'gov.uk',type:'government-primary',score:8},
 {domain:'state.gov',type:'government-primary',score:8},
 {domain:'dawn.com',type:'local-media',score:6},
 {domain:'thebalochistanpost.net',type:'local-media',score:5},
 {domain:'mining.com',type:'industry-media',score:6},
 {domain:'news.google.com',type:'aggregator',score:null}
];
function gradeSource(raw){
 try{
  const host=new URL(raw).hostname.toLowerCase();
  const entry=sourceRegistry.find(x=>host===x.domain||host.endsWith('.'+x.domain));
  return entry?{type:entry.type,score:entry.score,domain:host}:{type:'unrated',score:null,domain:host};
 }catch{return {type:'unknown',score:null,domain:null}}
}
const normalizeTitle=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const identities=new Map();
for(const x of pending){
 const key=canonicalUrl(x.discoveryUrl)||x.id;
 const group=identities.get(key)||[];group.push(x);identities.set(key,group);
}
const reviewed=new Map();
if(existsSync(root+'editor-runs'))for(const name of readdirSync(root+'editor-runs').filter(x=>x.endsWith('.json'))){
 try{const run=JSON.parse(readFileSync(root+'editor-runs/'+name,'utf8'));
  if(run.schemaVersion!==2||run.leaseConfirmed!==true)continue;
  for(const v of run.verifications||[])if(['duplicate','excluded'].includes(v.outcome)&&v.reason&&v.sources?.length&&v.checkedAt){
   for(const id of v.candidateIds||[])reviewed.set(id,{outcome:v.outcome,reason:v.reason,run:name});
  }
 }catch{}
}
const uniquePending=[];
for(const group of identities.values()){
 if(group.some(x=>done.has(x.id)||inboxIds.has(x.id)||reviewed.has(x.id)))continue;
 const anchor={...group[0],aliasIds:group.slice(1).map(x=>x.id)};
 anchor.sourceHome ||= group.find(x=>x.sourceHome)?.sourceHome;
 uniquePending.push(anchor);
}
const queue=uniquePending.map(x=>{
 const title=x.title||'';
 const figurativeStrike=/strikes? (?:(?:a|rare earths|mining|trade|energy|cooperation|security) ){0,3}(?:deal|pact|agreement)|strike energy|达成.*协议/i.test(title);
 const figurativeHostage=/economy hostage|industry remains hostage/i.test(title);
 const hits=rules.filter(([key, ,re])=>re.test(title)&&!(key==='operational-disruption'&&figurativeStrike)&&!(key==='personnel-security'&&figurativeHostage));
 const age=(now-Date.parse(x.published))/3600000;
 const signals=hits.map(([k])=>k);
 if(droneAttackLead(title))signals.push('drone-attack-lead');
 const has=k=>signals.includes(k);
 const severity=has('personnel-security')?30:has('violent-incident')?25:has('operational-disruption')?15:0;
 const impact=Math.min(25,(has('operational-disruption')?15:0)+(has('industry')?10:0)+(has('personnel-security')?15:0));
 const timeliness=Number.isFinite(age)&&age>=0?Math.max(0,20-age/12):0;
 const focus=has('priority-project')?15:has('chinese-interest')?10:has('drone-attack-lead')?10:0;
 const discoveryGrade=gradeSource(x.discoveryUrl);
 const declaredGrade=x.sourceHome?gradeSource(x.sourceHome):null;
 const sourceGrade={...discoveryGrade,discoveryDomain:discoveryGrade.domain,declaredPublisherDomain:declaredGrade?.domain??null,declaredPublisherType:declaredGrade?.type??null,declaredPublisherScore:declaredGrade?.score??null,provenance:discoveryGrade.type==='aggregator'?'aggregated-unverified':'direct-url'};
 // RSS publisher metadata is a lead, not proof of the article destination.
 const score=Math.min(100,Math.max(0,Math.round(severity+impact+timeliness+focus+(sourceGrade.score??0)-(has('jobs')?30:0)-(has('commentary')?10:0))));
 const operational=severity>0||impact>10;
 const relevance=has('jobs')&&!operational?'low':operational||has('priority-project')||has('industry')?'review':'unclassified';
 const priorityOverride=(has('priority-project')&&operational)||(has('chinese-interest')&&has('personnel-security'));
 const priority=priorityOverride||score>=80?'P0':score>=60?'P1':score>=40?'P2':'P3';
 const cohort=Number.isFinite(age)&&age>=0?(age<=24?'recent':age<=72?'rolling':'backlog'):'unknown';
 return {...x,score,priority,priorityOverride,cohort,relevance,sourceGrade,lifecycle:'pending_review',scoreComponents:{severity,impact,timeliness,focus,sourceReliability:sourceGrade.score},signals};
}).sort((a,b)=>a.priority.localeCompare(b.priority)||b.score-a.score||String(b.published).localeCompare(String(a.published))||a.id.localeCompare(b.id));
// Exact normalized headline matches within 48 hours are review hints, not automatic event merges.
const groups=new Map();
for(const item of queue){
 const key=normalizeTitle(item.title);
 if(key.length<35||!Number.isFinite(Date.parse(item.published)))continue;
 const group=groups.get(key)||[];
 group.push(item);groups.set(key,group);
}
let duplicateHints=0;
for(const group of groups.values()){
 if(group.length<2)continue;
 for(const item of group){
  const peers=group.filter(p=>p.id!==item.id&&Math.abs(Date.parse(p.published)-Date.parse(item.published))<=172800000);
  if(peers.length){item.possibleDuplicateIds=peers.map(p=>p.id);duplicateHints++;}
 }
}
// Token overlap provides additional review hints for differently worded headlines.
const stop=new Set('the a an of in on at to for and with by from as is are was were after over says said le la les de des du un une et en el los las del'.split(' '));
const index=new Map();
const tokens=new Map();
for(const item of queue){
 const t=new Set(normalizeTitle(item.title).split(' ').filter(w=>w.length>=3&&!stop.has(w)));
 tokens.set(item.id,t);
 if(t.size<5)continue;
 for(const w of t){const list=index.get(w)||[];list.push(item);index.set(w,list);}
}
let similarPairs=0;
for(const item of queue){
 const t=tokens.get(item.id);
 if(t.size<5||!Number.isFinite(Date.parse(item.published)))continue;
 const candidates=new Map();
 for(const w of t){
  const list=index.get(w)||[];
  if(list.length>100)continue;
  for(const peer of list)if(peer.id>item.id&&Math.abs(Date.parse(peer.published)-Date.parse(item.published))<=172800000)candidates.set(peer.id,peer);
 }
 for(const peer of candidates.values()){
  const p=tokens.get(peer.id);
  const overlap=[...t].filter(w=>p.has(w)).length;
  if(overlap<5||overlap/(t.size+p.size-overlap)<0.72)continue;
  (item.similarHeadlineIds??=[]).push(peer.id);
  (peer.similarHeadlineIds??=[]).push(item.id);
  similarPairs++;
 }
}
let crossLanguagePairs=0;
for(let i=0;i<queue.length;i++){
 const a=queue[i],sa=eventSignals(a.title);
 if(!sa.concepts.length||!sa.places.length)continue;
 for(const b of queue.slice(i+1)){
  if(Math.abs(Date.parse(a.published)-Date.parse(b.published))>172800000)continue;
  const sb=eventSignals(b.title);
  if(!sa.concepts.some(k=>sb.concepts.includes(k))||!sa.places.some(k=>sb.places.includes(k)))continue;
  (a.crossLanguageReviewIds??=[]).push(b.id);(b.crossLanguageReviewIds??=[]).push(a.id);crossLanguagePairs++;
 }
}
// All urgent candidates precede routine work. Overflow is explicit, not discarded.
const reviewBatch=[];
const selected=new Set();
function take(items,limit){
 let n=0;
 for(const item of items){
  if(n>=limit||reviewBatch.length>=60)break;
  if(selected.has(item.id))continue;
  selected.add(item.id);reviewBatch.push(item.id);n++;
 }
}
// Routine editions prioritize the last 72 hours; older leads remain in separate pages.
const fresh=queue.filter(x=>['recent','rolling'].includes(x.cohort)&&x.relevance!=='low');
take(fresh.filter(x=>x.priority==='P0'),60);
take(fresh.filter(x=>x.cohort==='recent'&&x.signals.includes('drone-attack-lead')),12);
take(fresh.filter(x=>x.cohort==='recent'&&x.relevance==='review'),30);
take(fresh.filter(x=>x.cohort==='rolling'&&x.relevance==='review'),20);
take(fresh.filter(x=>x.cohort==='recent'),60);
take(fresh,60);
// Materialize the advisory batch so editors need not scan the full backlog.
const batchLookup=new Map(queue.map(item=>[item.id,item]));
const batchItems=reviewBatch.map(id=>batchLookup.get(id));
const batchSet=new Set(reviewBatch);
const reviewGroups=batchItems.map(item=>{
 const ids=[...new Set([...(item.possibleDuplicateIds||[]),...(item.similarHeadlineIds||[]),...(item.crossLanguageReviewIds||[])])];
 return {anchorId:item.id,relatedCount:ids.length,related:ids.slice(0,8).map(id=>batchLookup.get(id)).filter(Boolean).map(peer=>({id:peer.id,title:peer.title,discoveryUrl:peer.discoveryUrl,published:peer.published,sourceGrade:peer.sourceGrade,inBatch:batchSet.has(peer.id)}))};
}).filter(group=>group.relatedCount>0);
const batchGenerated=new Date().toISOString();
writeFileSync(root+'editor-batch.json',JSON.stringify({...provenance,generated:batchGenerated,advisory:true,limit:60,urgentOverflow:queue.filter(x=>x.priority==='P0'&&!selected.has(x.id)).map(x=>x.id),reviewGroups,queue:batchItems},null,2)+'\n');
const archiveTrace={processedIds:done.size,linkedProcessedIds:[...done].filter(id=>archiveLinks.has(id)).length,unlinkedProcessedIds:[...done].filter(id=>!archiveLinks.has(id)).length,linkedCandidateIds:archiveLinks.size,livePublicationVerified:null};
const result={...provenance,archiveTrace,reviewBatchFile:'editor-batch.json',reviewBatchGenerated:batchGenerated,reviewBatch,reviewBatchPolicy:{limit:60,urgent:60,recent:30,rolling:20,backlog:0,advisory:true},duplicateHints,similarPairs,crossLanguagePairs,canonicalDuplicates:pending.length-identities.size,declaredPublisherCoverage:queue.filter(x=>x.sourceGrade.declaredPublisherDomain).length,declaredPublisherRated:queue.filter(x=>x.sourceGrade.declaredPublisherScore!==null).length,sourceCounts:Object.fromEntries([...new Set(queue.map(x=>x.sourceGrade.type))].map(k=>[k,queue.filter(x=>x.sourceGrade.type===k).length])),dispositionCount:reviewed.size,lifecycleCounts:{pending_review:queue.length,submitted:pending.filter(x=>!done.has(x.id)&&inboxIds.has(x.id)).length,archived:pending.filter(x=>done.has(x.id)).length},relevanceCounts:Object.fromEntries(['low','review','unclassified'].map(k=>[k,queue.filter(x=>x.relevance===k).length])),generated:batchGenerated,total:pending.length,confirmed:pending.filter(x=>done.has(x.id)).length,submitted:pending.filter(x=>!done.has(x.id)&&inboxIds.has(x.id)).length,remaining:queue.length,highPriority:queue.filter(x=>['P0','P1'].includes(x.priority)).length,cohorts:Object.fromEntries(['recent','rolling','backlog','unknown'].map(k=>[k,queue.filter(x=>x.cohort===k).length])),scoringVersion:4,queue};
writeFileSync(root+'editor-queue.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,queue:undefined}));

const pageSize=20;
const pages=Math.ceil(queue.length/pageSize);
const cohortOrder=['recent','rolling','backlog','unknown'];
const cohortPages={};
const expectedPages=new Set();
for(const cohort of cohortOrder){
 const items=queue.filter(x=>x.cohort===cohort);
 const count=Math.ceil(items.length/pageSize);
 cohortPages[cohort]=count;
 for(let i=0;i<count;i++){
 const filename='editor-page-'+cohort+'-'+String(i+1).padStart(4,'0')+'.json';expectedPages.add(filename);writeFileSync(root+filename,JSON.stringify({...provenance,generated:result.generated,cohort,page:i+1,pages:count,queue:items.slice(i*pageSize,(i+1)*pageSize)},null,2)+'\n');}
}
for(let i=0;i<pages;i++){
 const filename='editor-page-'+String(i+1).padStart(4,'0')+'.json';expectedPages.add(filename);writeFileSync(root+filename,JSON.stringify({...provenance,generated:result.generated,page:i+1,pages,queue:queue.slice(i*pageSize,(i+1)*pageSize)},null,2)+'\n');}
for(const name of readdirSync(root))if(/^editor-page-(?:(?:recent|rolling|backlog|unknown)-)?\d{4,}\.json$/.test(name)&&!expectedPages.has(name))unlinkSync(root+name);
writeFileSync(root+'editor-manifest.json',JSON.stringify({...result,queue:undefined,pageSize,pages,cohortPages},null,2)+'\n');
