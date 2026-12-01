import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root='content/collector/';
const pending=JSON.parse(readFileSync(root+'pending.json','utf8'));
const done=new Set(JSON.parse(readFileSync(root+'processed.json','utf8')));
const incoming=JSON.parse(readFileSync(process.argv[2],'utf8'));
// Preserve original candidate IDs and URLs; canonical keys are only for comparison.
function canonical(raw){
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.username||u.password)return null;
  u.hash='';
  for(const k of [...u.searchParams.keys()])if(/^utm_/i.test(k)||/^(fbclid|gclid|msclkid|oc)$/i.test(k))u.searchParams.delete(k);
  u.searchParams.sort();
  return u.href;
 }catch{return null}
}
const ids=new Set(pending.map(x=>x.id)),urls=new Set(pending.map(x=>canonical(x.discoveryUrl)).filter(Boolean));
let added=0;
let enriched=0;
const byUrl=new Map(pending.map(x=>[canonical(x.discoveryUrl),x]));
function publisherHome(raw){try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.origin:null}catch{return null}}
for(const x of incoming){
 if(!x||typeof x.discoveryUrl!=='string'||typeof x.title!=='string'||!x.title.trim()||!Number.isFinite(Date.parse(x.published)))continue;
 let u;try{u=new URL(x.discoveryUrl)}catch{continue}
 const key=canonical(x.discoveryUrl);if(!key)continue;
 // Keep the existing query allowlist after stripping known tracking parameters.
 if(new URL(key).search)continue;
 const id=createHash('sha256').update(x.discoveryUrl).digest('hex').slice(0,24);
 const home=publisherHome(x.sourceHome);
 const existing=byUrl.get(key);
 if(existing&&!existing.sourceHome&&home){existing.sourceHome=home;enriched++;}
 if(ids.has(id)||done.has(id)||urls.has(key))continue;
 pending.push({id,title:x.title.slice(0,500),discoveryUrl:x.discoveryUrl,source:String(x.source||'').slice(0,200),sourceHome:home,published:new Date(x.published).toISOString(),query:'global-127'});
 ids.add(id);urls.add(key);byUrl.set(key,pending.at(-1));added++;
}
pending.sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)||a.id.localeCompare(b.id));
writeFileSync(root+'pending.json',JSON.stringify(pending,null,2)+'\n');
console.log(JSON.stringify({incoming:incoming.length,added,enriched,total:pending.length}));
