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
for(const n of ['b','c'])assert.equal(existsSync(join(dir,'content/inbox/'+n+'.json')),true);
console.log('PASS: mixed batch, bilingual atomic validation, candidate provenance and acknowledgment');
} finally {rmSync(dir,{recursive:true,force:true});}
