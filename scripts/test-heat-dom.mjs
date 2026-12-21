// No browser or external network: DOM simulation exercises the course event handlers.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {renderHeat,initHeat} from '../assets/heat-course.mjs';
import {renderCourseTable} from '../assets/course-tables.js';
const require=createRequire(process.env.HEAT_TEST_MODULE_ROOT?process.env.HEAT_TEST_MODULE_ROOT+'/package.json':import.meta.url);
const {JSDOM}=require('jsdom');
const read=lang=>JSON.parse(readFileSync('content/training-'+lang+'.json','utf8'));
const zh=read('zh'),en=read('en');
const renderBody=s=>s.split(/\n\s*\n/).map(b=>renderCourseTable(b,x=>x,'en')||'<p>'+b+'</p>').join('');
let current;
function mount(data,slug='',view='',saved={}){
 current?.window.close();
 const dom=new JSDOM('<div id="app"></div>',{url:'https://example.test/training/'+data.lang+'/'+(slug?slug+'/':'')+(view?'?view='+view:''),pretendToBeVisual:true});
 current=dom;const w=dom.window;
 Object.assign(globalThis,{window:w,document:w.document,location:w.location,localStorage:w.localStorage});
 w.HTMLElement.prototype.scrollIntoView=function(){};
 for(const [k,v] of Object.entries(saved))w.localStorage.setItem(k,v);
 w.document.querySelector('#app').innerHTML=renderHeat({data,lang:data.lang,slug,view,richBody:renderBody});
 initHeat({data,lang:data.lang,slug,view});return w;
}
const snapshot=()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]));
let w=mount(zh);
const search=document.querySelector('#heat-search');search.value='失联';search.dispatchEvent(new w.Event('input',{bubbles:true}));assert.ok([...document.querySelectorAll('.heat-module')].some(e=>e.hidden));assert.ok([...document.querySelectorAll('.heat-module')].some(e=>!e.hidden));
w=mount(zh,'02');assert.equal(document.querySelector('[data-heat-studied]'),null);const note=document.querySelector('[data-heat-note]');note.value='Fictional exercise details';note.dispatchEvent(new w.Event('input',{bubbles:true}));let saved=snapshot();
w=mount(en,'02','',saved);assert.equal(document.querySelector('[data-heat-studied]'),null);assert.equal(document.querySelector('[data-heat-note]').value,'Fictional exercise details');
const closed=[...document.querySelectorAll('.heat-lesson:not([open])')];w.dispatchEvent(new w.Event('beforeprint'));assert.equal(document.querySelectorAll('.heat-lesson:not([open])').length,0);assert.ok(document.querySelector('.heat-print-note'));w.dispatchEvent(new w.Event('afterprint'));assert.equal(document.querySelectorAll('.heat-lesson:not([open])').length,closed.length);
// Every module has a usable independent case; state is isolated between modules.
let courseSaved={};
for(const module of zh.modules){
 w=mount(zh,module.slug,'',courseSaved);
 assert.equal(document.querySelectorAll('.heat-scene').length,module.guided.stages.length);
 assert.equal(document.querySelectorAll('.heat-foundation article').length,2);
 assert.ok(document.querySelector('.heat-foundation').compareDocumentPosition(document.querySelector('#heat-guided')) & w.Node.DOCUMENT_POSITION_FOLLOWING);
 const d=module.guided.stages[0].decisions[0],wrong=d.options.findIndex(o=>!o.supported);
 document.querySelector('[data-heat-decision="'+d.id+'"][data-choice="'+wrong+'"]').click();
 assert.ok(document.querySelector('#decision-feedback-'+d.id).textContent.includes(d.options[wrong].feedback));
 document.querySelector('.heat-scene-nav [data-heat-stage="1"]').click();
 courseSaved=snapshot();
 w=mount(en,module.slug,'',courseSaved);
 assert.equal(document.querySelector('.heat-scene-nav [aria-current]').dataset.heatStage,'1');
 const ed=en.modules.find(m=>m.slug===module.slug).guided.stages[0].decisions[0];
 assert.ok(document.querySelector('#decision-feedback-'+d.id).textContent.includes(ed.options[wrong].feedback));
 if(module.slug==='11')assert.ok(document.querySelector('.heat-method-link').getAttribute('href').startsWith('/training/en/02/'));
}
w=mount(zh,'02','',courseSaved);document.querySelector('#heat-guided-reset').click();courseSaved=snapshot();
w=mount(zh,'01','',courseSaved);assert.equal(document.querySelector('.heat-scene-nav [aria-current]').dataset.heatStage,'1');
w=mount(zh,'02','',courseSaved);assert.equal(document.querySelector('.heat-scene-nav [aria-current]').dataset.heatStage,'0');
// The guided case supports revision, multiple reasonable actions and language continuity.
w=mount(zh,'01');assert.equal(document.querySelectorAll('.heat-scene').length,3);
assert.equal(document.querySelectorAll('.heat-evidence article').length,9);
document.querySelector('[data-heat-decision="verify"][data-choice="1"]').click();
assert.ok(document.querySelector('#decision-feedback-verify').textContent.includes('还需要'));
document.querySelector('[data-heat-decision="verify"][data-choice="0"]').click();
assert.ok(document.querySelector('#decision-feedback-verify').textContent.includes('可行'));
document.querySelector('.heat-scene-nav [data-heat-stage="1"]').click();
document.querySelector('[data-heat-decision="alternative"][data-choice="1"]').click();
saved=snapshot();w=mount(en,'01','',saved);
assert.equal(document.querySelector('#scene-route').hidden,false);
assert.equal(document.querySelector('[data-heat-decision="alternative"][data-choice="1"]').getAttribute('aria-pressed'),'true');
assert.ok(document.querySelector('#decision-feedback-alternative').textContent.includes('also workable'));
document.querySelector('#heat-guided-reset').click();
assert.equal(document.querySelector('#scene-arrival').hidden,false);
assert.ok([...document.querySelectorAll('.heat-choice-feedback')].every(e=>e.hidden));
w=mount(zh,'01','practice');
const first=document.querySelector('.heat-question');first.querySelector('[data-heat-explain]').click();
assert.ok(document.querySelector('#heat-quiz-error').textContent.includes('先'));
first.querySelector('input').click();first.querySelector('[data-heat-explain]').click();
assert.equal(document.querySelectorAll('.heat-feedback').length,1);assert.equal(document.querySelector('#heat-result'),null);
const firstId=first.id;document.querySelector('#'+firstId+' input:not(:checked)').click();
assert.equal(document.querySelectorAll('.heat-feedback').length,0,'Changing an answer removes obsolete feedback');
w=mount(zh,'01','practice');document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-quiz-error').textContent);assert.equal(document.querySelector('#heat-result'),null);
const practice=zh.questions.filter(q=>q.mode==='practice'&&q.module==='01');
for(const q of practice)document.querySelector('input[name="q-'+q.id+'"][value="'+q.answer+'"]').click();
document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));assert.equal(document.querySelectorAll('.heat-feedback').length,15);assert.ok([...document.querySelectorAll('.heat-question input')].every(x=>x.disabled));
saved=snapshot();w=mount(en,'01','practice',saved);assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));document.querySelector('#heat-review').click();assert.equal([...document.querySelectorAll('.heat-question')].filter(q=>!q.hidden).length,0);document.querySelector('#heat-retake').click();assert.equal(document.querySelector('#heat-result'),null);assert.equal(document.querySelectorAll('input:checked').length,0);
w=mount(en,'11','exam');assert.equal(document.querySelector('[data-heat-explain]'),null);const exam=en.questions.filter(q=>q.mode==='exam');for(const q of exam){const a=q.module==='01'&&Number(q.id.split('-')[1])<=13?(q.answer+1)%q.options.length:q.answer;document.querySelector('input[name="q-'+q.id+'"][value="'+a+'"]').click()}
document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-result').textContent.includes('94%'));assert.ok(document.querySelector('#heat-result').textContent.includes('Review the feedback'));
// Selected-option feedback follows its canonical option after shuffling.
w=mount(zh,'02','practice');
const feedbackQuestion=zh.questions.find(q=>q.id==='02-S3');
document.querySelector('input[name="q-02-S3"][value="1"]').click();
document.querySelector('[data-heat-explain="02-S3"]').click();
assert.ok(document.querySelector('#feedback-02-S3').textContent.includes(feedbackQuestion.feedback[1]));
// A blocked storage policy does not prevent learning or answering.
w=mount(zh,'03','practice');const proto=Object.getPrototypeOf(localStorage),original=proto.setItem;proto.setItem=()=>{throw Error('blocked')};document.querySelector('.heat-question input').click();assert.ok(document.querySelector('#heat-storage').textContent.includes('未允许保存'));proto.setItem=original;
// Complete application boot with filesystem-backed fetch; no network resources are loaded.
w=mount(zh);globalThis.fetch=async input=>{const path=new URL(input,'https://example.test').pathname;const body=readFileSync('.'+path,'utf8');return {ok:true,json:async()=>JSON.parse(body)}};
Object.defineProperty(globalThis,'navigator',{value:w.navigator,configurable:true});
await import('../assets/app.js?heat-dom-check');
assert.equal(document.querySelectorAll('.heat-module').length,11);assert.ok(!document.body.textContent.includes('Content unavailable'));
for(const data of [zh,en])for(const slug of ['01','10','11']){
 w=mount(data,slug);Object.defineProperty(globalThis,'navigator',{value:w.navigator,configurable:true});
 await import('../assets/app.js?heat-dom-check-'+data.lang+'-'+slug);
 assert.ok(!document.body.textContent.includes('Content unavailable'),data.lang+'/'+slug+' full application boot');
 assert.equal(document.querySelectorAll('.article-content .course-data-table').length,0,data.lang+'/'+slug+' has no instructor observation table');
}
current.window.close();
console.log('HEAT_DOM_PASS: guided scenes, specific feedback, acceptable alternatives, practice explanations, search, notes persistence, language continuity, printing, incomplete-submit guard, marking, feedback, wrong-answer review, retake, per-module thresholds, storage failure and full app boot.');
