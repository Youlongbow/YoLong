import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const dir=mkdtempSync(join(tmpdir(),'raven-editor-'));
const root=join(dir,'content/collector');
const put=(name,value)=>writeFileSync(join(root,name),JSON.stringify(value));
const get=name=>JSON.parse(readFileSync(join(root,name),'utf8'));
const run=(name,...args)=>execFileSync(process.execPath,[fileURLToPath(new URL(name,import.meta.url)),...args],{cwd:dir,encoding:'utf8'});
try{
 mkdirSync(root,{recursive:true});mkdirSync(join(dir,'content/inbox'),{recursive:true});
 const date=h=>new Date(Date.now()-h*3600000).toISOString();
 const item=(id,title,url,h=1,extra={})=>({id,title,discoveryUrl:url,published:date(h),...extra});
 put('pending.json',[
 item('a','Workers strike at major copper mine over unpaid wages','https://reuters.com/a'),
 item('b','Major copper mine workers strike over unpaid wages','https://apnews.com/b'),
 item('c','Simandou railway closure disrupts mining operations','https://news.google.com/rss/articles/c?oc=5',2,{sourceHome:'https://riotinto.com'}),
 item('d','Historical mine closure','https://example.com/d',100),
 item('e','Future report','https://example.com/e',-10),
 item('f','Submitted report','https://example.com/f'),
 item('g','Processed report','https://example.com/g')
 ]);
 put('processed.json',['g']);
 writeFileSync(join(dir,'content/inbox/draft.json'),JSON.stringify({candidateIds:['f']}));
 put('incoming.json',[item('new','Duplicate article','https://reuters.com/a?utm_source=test'),item('new2','New port closure','https://example.com/new')]);
 run('merge-editor-handoff.mjs',join(root,'incoming.json'));
 assert.equal(get('pending.json').length,8);
 put('editor-page-9999.json',{});
 run('rank-candidates.mjs');
 const m=get('editor-manifest.json'),q=get('editor-queue.json').queue;
 assert.equal(m.remaining,6);assert.equal(m.submitted,1);assert.equal(m.confirmed,1);
 assert.equal(m.cohorts.unknown,1);assert.equal(m.cohorts.backlog,1);
 assert.equal(q.find(x=>x.id==='c').priority,'P0');
 assert.equal(q.find(x=>x.id==='c').sourceGrade.declaredPublisherDomain,'riotinto.com');
 assert.equal(q.find(x=>x.id==='c').sourceGrade.score,null);
 assert.ok(q.find(x=>x.id==='a').similarHeadlineIds.includes('b'));
 assert.ok(q.every(x=>x.score>=0&&x.score<=100));
 assert.equal(new Set(m.reviewBatch).size,m.reviewBatch.length);
 const batch=get('editor-batch.json');
 assert.equal(batch.generated,m.generated);
 assert.deepEqual(batch.queue.map(x=>x.id),m.reviewBatch);
 assert.ok(batch.queue.length<=60);
 assert.ok(batch.queue.every(x=>['recent','rolling'].includes(x.cohort)));
 assert.ok(get('editor-page-backlog-0001.json').queue.some(x=>x.id==='d'));
 assert.ok(!batch.queue.some(x=>x.id==='d'||x.id==='e'));
 assert.ok(batch.reviewGroups.find(x=>x.anchorId==='a').related.some(x=>x.id==='b'));
 assert.ok(batch.reviewGroups.every(x=>x.related.length<=8));
 assert.ok(!existsSync(join(root,'editor-page-9999.json')));
 assert.equal(get('editor-page-recent-0001.json').queue.length,4);
 // Isolated drone leads must follow P0 and retain ordinary coverage.
 const original=get('pending.json');
 put('pending.json',[...original,item('drone','Drone attack hits oil depot','https://reuters.com/drone')]);
 run('rank-candidates.mjs');
 const focused=get('editor-batch.json').queue;
 assert.ok(focused.findIndex(x=>x.id==='c')<focused.findIndex(x=>x.id==='drone'));
 assert.ok(focused.findIndex(x=>x.id==='drone')<focused.findIndex(x=>x.id==='a'));
 put('pending.json',original);
 run('rank-candidates.mjs');
 // Same article from different collectors gets one review slot and preserves aliases.
 const pending=get('pending.json');pending.push({...pending[0],id:'alias',discoveryUrl:pending[0].discoveryUrl+'?utm_source=other'});
 pending.push(item('fr','Grève en Guinée sur le chemin de fer de Simandou','https://example.com/fr'));
 pending.push(item('zh','几内亚西芒杜铁路工人罢工导致运输受阻','https://example.com/zh'));
 put('pending.json',pending);run('rank-candidates.mjs');
 const enriched=get('editor-batch.json');
 assert.ok(get('editor-queue.json').queue.find(x=>x.id===pending[0].id).aliasIds.includes('alias'));
 assert.ok(!get('editor-queue.json').queue.some(x=>x.id==='alias'));
 assert.ok(enriched.queue.find(x=>x.id==='fr').crossLanguageReviewIds.includes('zh'));
 const many=Array.from({length:65},(_,i)=>item('urgent'+i,'Simandou mine attack '+i,'https://example.com/urgent/'+i));
 put('pending.json',many);run('rank-candidates.mjs');
 const urgent=get('editor-batch.json');assert.equal(urgent.queue.length,60);assert.equal(urgent.urgentOverflow.length,5);
 // Editorial exclusions survive later ranking; unread/failed records do not.
 mkdirSync(join(root,'editor-runs'));
 put('editor-runs/checked.json',{schemaVersion:2,leaseConfirmed:true,verifications:[
  {candidateIds:['urgent0'],outcome:'excluded',reason:'Different business subject after source review',sources:[{url:'https://example.com/urgent/0'}],checkedAt:date(0)},
  {candidateIds:['urgent1'],outcome:'excluded',reason:'Unread',sources:[]}]});
 run('rank-candidates.mjs');
 assert.ok(!get('editor-queue.json').queue.some(x=>x.id==='urgent0'));
 assert.ok(get('editor-queue.json').queue.some(x=>x.id==='urgent1'));
 put('pending.json',[item('pact','China and Guinea strike mining pact','https://example.com/pact'),item('real','Simandou workers strike closes rail line','https://example.com/strike')]);
 run('rank-candidates.mjs');
 assert.ok(!get('editor-queue.json').queue.find(x=>x.id==='pact').signals.includes('operational-disruption'));
 assert.ok(get('editor-queue.json').queue.find(x=>x.id==='real').signals.includes('operational-disruption'));
 console.log('PASS editorial queue regression fixtures including canonical aliases, multilingual hints and urgent overflow');
}finally{rmSync(dir,{recursive:true,force:true});}
