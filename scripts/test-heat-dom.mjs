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
w=mount(zh,'02');const studied=document.querySelector('[data-heat-studied]');studied.click();const note=document.querySelector('[data-heat-note]');note.value='Fictional exercise details';note.dispatchEvent(new w.Event('input',{bubbles:true}));let saved=snapshot();
w=mount(en,'02','',saved);assert.equal(document.querySelector('[data-heat-studied]').checked,true);assert.equal(document.querySelector('[data-heat-note]').value,'Fictional exercise details');
const closed=[...document.querySelectorAll('.heat-lesson:not([open])')];w.dispatchEvent(new w.Event('beforeprint'));assert.equal(document.querySelectorAll('.heat-lesson:not([open])').length,0);assert.ok(document.querySelector('.heat-print-note'));w.dispatchEvent(new w.Event('afterprint'));assert.equal(document.querySelectorAll('.heat-lesson:not([open])').length,closed.length);
w=mount(zh,'01','practice');document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-quiz-error').textContent);assert.equal(document.querySelector('#heat-result'),null);
const practice=zh.questions.filter(q=>q.mode==='practice'&&q.module==='01');
for(const q of practice)document.querySelector('input[name="q-'+q.id+'"][value="'+q.answer+'"]').click();
document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));assert.equal(document.querySelectorAll('.heat-feedback').length,15);assert.ok([...document.querySelectorAll('.heat-question input')].every(x=>x.disabled));
saved=snapshot();w=mount(en,'01','practice',saved);assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));document.querySelector('#heat-review').click();assert.equal([...document.querySelectorAll('.heat-question')].filter(q=>!q.hidden).length,0);document.querySelector('#heat-retake').click();assert.equal(document.querySelector('#heat-result'),null);assert.equal(document.querySelectorAll('input:checked').length,0);
w=mount(en,'11','exam');const exam=en.questions.filter(q=>q.mode==='exam');for(const q of exam){const a=q.module==='01'&&Number(q.id.split('-')[1])<=13?(q.answer+1)%q.options.length:q.answer;document.querySelector('input[name="q-'+q.id+'"][value="'+a+'"]').click()}
document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-result').textContent.includes('94%'));assert.ok(document.querySelector('#heat-result').textContent.includes('Review the feedback'));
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
 assert.equal(document.querySelectorAll('.article-content .course-data-table').length,1,data.lang+'/'+slug+' observable criteria table');
}
current.window.close();
console.log('HEAT_DOM_PASS: search, learning/notes persistence, language continuity, printing, incomplete-submit guard, marking, feedback, wrong-answer review, retake, per-module thresholds, storage failure and full app boot.');
