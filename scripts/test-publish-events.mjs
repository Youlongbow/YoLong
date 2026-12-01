import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const script=resolve('scripts/publish-events.mjs');
const dir=mkdtempSync(join(tmpdir(),'raven-test-'));
try {
for(const p of ['content/inbox','content/collector'])mkdirSync(join(dir,p),{recursive:true});
const put=(p,v)=>writeFileSync(join(dir,p),JSON.stringify(v));
const get=p=>JSON.parse(readFileSync(join(dir,p),'utf8'));
const id='a'.repeat(24), other='b'.repeat(24);
for(const l of ['zh','en'])put('content/security-'+l+'.json',{events:[]});
put('content/collector/pending.json',[{id},{id:other}]);
put('content/collector/processed.json',[]);
const payload={title:'Isolated test fixture title',summary:'Test only',region:'Test',body:'Isolated fixture '.repeat(8)+' https://example.org/test',eventDate:'2026-01-01'};
const event={slug:'fixture-one',date:'2026-01-01',category:'security',candidateIds:[id],zh:payload,en:payload};
put('content/inbox/a.json',event);
put('content/inbox/b.json',{...event,slug:'fixture-two',candidateIds:[other],en:{...payload,eventDate:'2026-01-02'}});
put('content/inbox/c.json',{...event,slug:'fixture-three'});
const run=spawnSync(process.execPath,[script],{cwd:dir,encoding:'utf8'});
assert.equal(run.status,0,run.stderr);
for(const l of ['zh','en'])assert.deepEqual(get('content/security-'+l+'.json').events.map(x=>x.slug),['fixture-one']);
assert.deepEqual(get('content/collector/processed.json'),[id]);
assert.equal(existsSync(join(dir,'content/inbox/a.json')),false);
for(const n of ['b','c'])assert.equal(existsSync(join(dir,'content/inbox/'+n+'.json')),false);
assert.equal(get('content/collector/processed.json').includes(other),false);
assert.equal(existsSync(join(dir,'content/collector/rejected')),true);
put('content/inbox/retry.json',{...event,slug:'fixture-two',candidateIds:[other]});
const retry=spawnSync(process.execPath,[script],{cwd:dir,encoding:'utf8'});
assert.equal(retry.status,0,retry.stderr);
assert.deepEqual(get('content/collector/processed.json'),[id,other]);
put('content/inbox/update.json',{...event,date:'2026-01-03',zh:{...payload,sourceUrls:['https://example.org/new']},en:{...payload,sourceUrls:['https://example.org/new']}});
let update=spawnSync(process.execPath,[script],{cwd:dir,encoding:'utf8'});
assert.equal(update.status,0,update.stderr);
for(const l of ['zh','en']){
 const record=get('content/security-'+l+'.json').events.find(x=>x.slug==='fixture-one');
 assert.equal(record.date,'2026-01-03');assert.equal(record.eventDate,'2026-01-01');
 assert.ok(record.sourceUrls.includes('https://example.org/new'));
}
put('content/inbox/invalid-date.json',{...event,date:'2026-02-30'});
put('content/inbox/invalid-source.json',{...event,date:'2026-01-04',en:{...payload,sourceUrls:['https://example.org/']}});
put('content/inbox/changed-event-date.json',{...event,date:'2026-01-04',zh:{...payload,eventDate:'2026-01-02'},en:{...payload,eventDate:'2026-01-02'}});
const invalid=spawnSync(process.execPath,[script],{cwd:dir,encoding:'utf8'});
assert.equal(invalid.status,0,invalid.stderr);
assert.equal(JSON.parse(invalid.stdout.trim().split('\n').at(-1)).rejected.length,3);
for(const l of ['zh','en'])assert.equal(get('content/security-'+l+'.json').events.find(x=>x.slug==='fixture-one').date,'2026-01-03');
console.log('PASS: mixed batch, bilingual atomic validation, candidate provenance and acknowledgment');
} finally {rmSync(dir,{recursive:true,force:true});}
