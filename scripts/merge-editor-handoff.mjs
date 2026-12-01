import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root='content/collector/';
const pending=JSON.parse(readFileSync(root+'pending.json','utf8'));
const done=new Set(JSON.parse(readFileSync(root+'processed.json','utf8')));
const incoming=JSON.parse(readFileSync(process.argv[2],'utf8'));
const ids=new Set(pending.map(x=>x.id)),urls=new Set(pending.map(x=>x.discoveryUrl));
let added=0;
for(const x of incoming){
 if(!x||typeof x.discoveryUrl!=='string'||typeof x.title!=='string'||!x.title.trim()||!Number.isFinite(Date.parse(x.published)))continue;
 let u;try{u=new URL(x.discoveryUrl)}catch{continue}
 if(u.protocol!=='https:'||u.username||u.password||u.hash)continue;
 if(u.search&&!(u.hostname==='news.google.com'&&u.pathname.startsWith('/rss/articles/')&&u.search==='?oc=5'))continue;
 const id=createHash('sha256').update(x.discoveryUrl).digest('hex').slice(0,24);
 if(ids.has(id)||done.has(id)||urls.has(x.discoveryUrl))continue;
 pending.push({id,title:x.title.slice(0,500),discoveryUrl:x.discoveryUrl,source:String(x.source||'').slice(0,200),published:new Date(x.published).toISOString(),query:'global-127'});
 ids.add(id);urls.add(x.discoveryUrl);added++;
}
pending.sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)||a.id.localeCompare(b.id));
writeFileSync(root+'pending.json',JSON.stringify(pending,null,2)+'\n');
console.log(JSON.stringify({incoming:incoming.length,added,total:pending.length}));
