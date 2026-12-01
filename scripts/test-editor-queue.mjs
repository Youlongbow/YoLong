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
 assert.ok(batch.reviewGroups.find(x=>x.anchorId==='a').related.some(x=>x.id==='b'));
 assert.ok(batch.reviewGroups.every(x=>x.related.length<=8));
 assert.ok(!existsSync(join(root,'editor-page-9999.json')));
 assert.equal(get('editor-page-recent-0001.json').queue.length,4);
 console.log('PASS editorial queue regression fixtures');
}finally{rmSync(dir,{recursive:true,force:true});}
