import {readFileSync,writeFileSync} from 'node:fs';
const root='content/collector/';
const pending=JSON.parse(readFileSync(root+'pending.json','utf8'));
const done=new Set(JSON.parse(readFileSync(root+'processed.json','utf8')));
const rules=[
 ['priority-project',45,/simandou|simfer|bwcs|chagai|nok kundi|saindak|reko diq/i],
 ['personnel-security',35,/kidnap|abduct|hostage|enlèvement|绑架|劫持/i],
 ['violent-incident',30,/attack|ambush|explosion|killed|袭击|爆炸/i],
 ['operational-disruption',25,/strike|blockade|shutdown|sabotage|closure|disruption|grève|manifestation/i],
 ['industry',12,/mining|mine|pipeline|oil|port|railway|shipping|矿业/i],
 ['chinese-interest',25,/chinese|china|中国|中资/i],
 ['commentary',-15,/opinion|editorial|analysis|forecast|outlook/i],
 ['jobs',-30,/vacancy|job opening|careers|recruitment/i]
];
const now=Date.now();
const handoff=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):null;
const provenance={collectionRunId:handoff?.run_id??null,trialId:handoff?.trial_id??null,collectionObservedAt:handoff?.observed_at??null,collectionComplete:handoff?.collection_complete??null};
const inboxIds=new Set();
const {readdirSync}=await import('node:fs');
for(const name of readdirSync('content/inbox').filter(n=>n.endsWith('.json'))){
 try{for(const id of JSON.parse(readFileSync('content/inbox/'+name,'utf8')).candidateIds||[])inboxIds.add(id)}catch{}
}
const queue=pending.filter(x=>!done.has(x.id)&&!inboxIds.has(x.id)).map(x=>{
 const hits=rules.filter(([, ,re])=>re.test(x.title||''));
 const age=Math.max(0,(now-Date.parse(x.published))/3600000);
 const score=hits.reduce((a,[,n])=>a+n,0)+(Number.isFinite(age)?Math.max(0,24-age/3):0);
 return {...x,score:Math.round(score),signals:hits.map(([k])=>k)};
}).sort((a,b)=>b.score-a.score||String(b.published).localeCompare(String(a.published))||a.id.localeCompare(b.id));
const result={...provenance,generated:new Date().toISOString(),total:pending.length,confirmed:pending.filter(x=>done.has(x.id)).length,submitted:pending.filter(x=>!done.has(x.id)&&inboxIds.has(x.id)).length,remaining:queue.length,highPriority:queue.filter(x=>x.score>=60).length,queue};
writeFileSync(root+'editor-queue.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,queue:undefined}));

const pageSize=20;
const pages=Math.ceil(queue.length/pageSize);
for(let i=0;i<pages;i++)writeFileSync(root+'editor-page-'+String(i+1).padStart(4,'0')+'.json',JSON.stringify({...provenance,generated:result.generated,page:i+1,pages,queue:queue.slice(i*pageSize,(i+1)*pageSize)},null,2)+'\n');
writeFileSync(root+'editor-manifest.json',JSON.stringify({...result,queue:undefined,pageSize,pages},null,2)+'\n');
