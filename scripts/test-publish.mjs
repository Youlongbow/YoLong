import {existsSync,mkdtempSync,mkdirSync,copyFileSync,writeFileSync,readFileSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const cwd=mkdtempSync(join(tmpdir(),'raven-publisher-'));
const script=resolve('scripts/publish-events.mjs');
const setup=()=>{
 mkdirSync(join(cwd,'content','inbox'),{recursive:true});
 for(const lang of ['zh','en'])copyFileSync('content/security-'+lang+'.json',join(cwd,'content','security-'+lang+'.json'));
};
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const template={
 slug:'2099-01-01-publisher-self-test',
 date:'2099-01-01',
 category:'transport',
 zh:{title:'自动发布流程内部测试（不会进入正式事件库）',summary:'这是在独立临时目录内执行的双语发布校验样本，用于检查错误稿件拦截和归档事务行为。',region:'测试环境',body:'这是一个完全虚构且仅限临时目录的验收测试样本。测试的第一部分检查事实摘要字段、文章标题和日期是否满足最低编辑质量要求。第二部分检查来源链接结构、中英文同步、重复记录判定和错误稿件隔离行为。第三部分检查程序写入后的排序和状态，以及原稿被移出输入目录的行为。整个测试不涉及任何真实事件，不修改网站业务数据，也不会公开发表。技术来源：https://example.org/sample/fictional-test 。'},
 en:{title:'Isolated synthetic event for publication validation',summary:'This isolated, entirely synthetic internal test fixture checks the bilingual publishing quality gate and archive transaction rules.',region:'Test environment',body:'This completely fictional test fixture is created exclusively within an isolated temporary directory and does not describe an actual event. It first checks the minimum standards for bilingual headlines, factual summaries and article body completeness. It then verifies that the publisher validates source URLs, performs event-level deduplication, updates both language archives together, and removes an accepted input. A separate deliberately invalid version verifies quarantine handling without modifying any production records. Source: https://example.org/sample/fictional-test . The fixture is never published.'}
};
try{
 setup();
 const before=JSON.parse(readFileSync(join(cwd,'content','security-zh.json'),'utf8')).events.length;
 writeFileSync(join(cwd,'content','inbox','test.json'),JSON.stringify(template));
 const valid=spawnSync(process.execPath,[script],{cwd,encoding:'utf8'});
 assert(valid.status===0,'Valid bilingual event rejected: '+valid.stderr);
 const z=JSON.parse(readFileSync(join(cwd,'content','security-zh.json'),'utf8'));
 const e=JSON.parse(readFileSync(join(cwd,'content','security-en.json'),'utf8'));
 assert(z.events.length===before+1&&e.events.length===before+1,'Bilingual insertion count wrong');
 assert(z.events[0].slug===template.slug&&e.events[0].slug===template.slug,'New event not sorted to first position');
 assert(!existsSync(join(cwd,'content','inbox','test.json')),'Successful publication must clear processed inbox file');
 console.log('PASS valid bilingual event insert');
 setup();
 const invalid=structuredClone(template);invalid.en.body='';
 writeFileSync(join(cwd,'content','inbox','test.json'),JSON.stringify(invalid));
 const bad=spawnSync(process.execPath,[script],{cwd,encoding:'utf8'});
 assert(bad.status===0,'Quarantine transaction failed: '+bad.stderr);
 const outcome=JSON.parse(bad.stdout.trim().split('\n').at(-1));
 assert(outcome.processedFiles===0&&outcome.rejected.length===1,'Malformed event unexpectedly accepted');
 const quarantine=join(cwd,'content','collector','rejected');
 const files=readdirSync(quarantine);
 assert(!existsSync(join(cwd,'content','inbox','test.json'))&&files.some(n=>n.endsWith('-test.json'))&&files.some(n=>n.endsWith('-test.json.reason.json')),'Invalid input must be quarantined with reason');
 const unchanged=JSON.parse(readFileSync(join(cwd,'content','security-zh.json'),'utf8'));
 assert(unchanged.events.length===before,'Invalid event modified production-archive copy');
 console.log('PASS invalid bilingual event rejection');
}finally{rmSync(cwd,{recursive:true,force:true})}
