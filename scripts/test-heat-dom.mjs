// No browser or external network: DOM simulation exercises the course event handlers.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {renderHeat,initHeat} from '../assets/heat-course.mjs';
import {certificateName,restoreCertificate,certificateSvg,certificatePdf} from '../assets/heat/certificate.mjs';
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
function choose(q,answer=q.answer){const f=document.querySelector('#question-'+q.id);if(!f)return;
 if(q.type==='order'){for(let i=0;i<answer.length;i++){const el=f.querySelector('[data-rank="'+i+'"]');el.value=String(answer[i]);el.dispatchEvent(new window.Event('change',{bubbles:true}));}}
 else for(const value of Array.isArray(answer)?answer:[answer])f.querySelector('input[value="'+value+'"]').click();
}
const wrong=q=>q.type==='multi'?[2]:q.type==='order'?[...q.answer].reverse():(q.answer+1)%q.options.length;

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
for(const q of practice)choose(q);
document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));assert.equal(document.querySelector('#heat-certificate-form'),null);assert.equal(document.querySelectorAll('.heat-feedback').length,15);assert.ok([...document.querySelectorAll('.heat-question input')].every(x=>x.disabled));
saved=snapshot();w=mount(en,'01','practice',saved);assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));document.querySelector('#heat-review').click();assert.equal([...document.querySelectorAll('.heat-question')].filter(q=>!q.hidden).length,0);document.querySelector('#heat-retake').click();assert.equal(document.querySelector('#heat-result'),null);assert.equal(document.querySelectorAll('input:checked').length,0);
w=mount(en,'11','exam');assert.equal(document.querySelector('[data-heat-explain]'),null);const exam=en.questions.filter(q=>q.mode==='exam'&&document.querySelector('#question-'+q.id));let failures=0;for(const q of exam)choose(q,q.module==='01'&&failures++<3?wrong(q):q.answer);
document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-result').textContent.includes('94%'));assert.ok(document.querySelector('#heat-result').textContent.includes('Review the feedback'));assert.equal(document.querySelector('#heat-certificate-form'),null,'A high overall score with a failed module does not qualify');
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
// Exercise every independent activity, including missing answers, corrections and cross-language restoration.
let activitySaved={};
for(const module of zh.modules){
 const a=module.activity;w=mount(zh,module.slug,'',activitySaved);
 assert.ok(document.querySelector('#heat-activity'));
 if(a.type==='branch'){
  const initial=a.nodes.find(n=>n.id===a.start);
  document.querySelector('[data-branch-choice="0"]').click();
  assert.equal(document.querySelector('[data-node]').dataset.node,initial.options[0].next);
  document.querySelector('#heat-activity-back').click();
  document.querySelector('[data-branch-choice="1"]').click();
  assert.equal(document.querySelector('[data-node]').dataset.node,initial.options[1].next,'Different choices reveal different situations');
  activitySaved=snapshot();w=mount(en,module.slug,'',activitySaved);
  assert.equal(document.querySelector('[data-node]').dataset.node,initial.options[1].next);
  assert.ok(document.querySelector('.heat-branch-feedback').textContent.includes(en.modules.find(m=>m.slug===module.slug).activity.nodes[0].options[1].feedback));
  let steps=0;while(document.querySelector('[data-branch-choice]')){document.querySelector('[data-branch-choice]').click();assert.ok(++steps<a.nodes.length)}
  assert.ok(document.querySelector('.heat-activity-end'));
 }else{
  const submit=()=>document.querySelector('#heat-activity-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  submit();
  if(a.type==='classify'){assert.ok(document.querySelector('#heat-activity-error').textContent);assert.equal(document.querySelectorAll('.heat-activity-feedback').length,0);
   for(const item of a.items){const el=document.querySelector('#activity-'+item.id);el.value=String((item.answer+1)%a.categories.length);el.dispatchEvent(new w.Event('change',{bubbles:true}));}
  }else{assert.ok(document.querySelector('.heat-activity-feedback').textContent.includes('需要补上'));for(const item of a.items)if(!item.required)document.querySelector('#activity-'+item.id).click();}
  submit();assert.equal(document.querySelectorAll('.heat-activity-feedback').length,4);
  for(const item of a.items){const el=document.querySelector('#activity-'+item.id);if(a.type==='classify'){el.value=String(item.answer);el.dispatchEvent(new w.Event('change',{bubbles:true}));}else if(el.checked!==item.required)el.click();}
  assert.equal(document.querySelectorAll('.heat-activity-feedback').length,0,'Changing choices removes obsolete feedback');
  submit();assert.equal([...document.querySelectorAll('.heat-activity-feedback strong')].filter(e=>e.textContent==='这一项判断合适').length,4);
  activitySaved=snapshot();w=mount(en,module.slug,'',activitySaved);assert.equal(document.querySelectorAll('.heat-activity-feedback').length,4);assert.ok(document.querySelector('.heat-activity-feedback').textContent.includes('This judgement fits'));
 }
 activitySaved=snapshot();
}
w=mount(zh,'02','',activitySaved);document.querySelector('#heat-activity-reset').click();activitySaved=snapshot();w=mount(zh,'03','',activitySaved);assert.equal(document.querySelectorAll('.heat-activity-feedback').length,4,'Activity reset is isolated to one module');
w=mount(zh,'02','',activitySaved);assert.equal(document.querySelectorAll('.heat-activity-feedback').length,0);
// Branch histories discard downstream choices after returning and changing the path.
w=mount(zh,'05');document.querySelector('[data-branch-choice="0"]').click();document.querySelector('[data-branch-choice="0"]').click();assert.equal(document.querySelector('[data-node]').dataset.node,'home');document.querySelector('#heat-activity-back').click();document.querySelector('#heat-activity-back').click();document.querySelector('[data-branch-choice="1"]').click();assert.equal(document.querySelector('[data-node]').dataset.node,'stay');assert.equal(document.querySelectorAll('.heat-path-history li').length,1);
// Old question versions do not silently award results against edited answers; notes survive.
w=mount(zh,'01','practice');document.querySelector('.heat-question input').click();const quizSaved=snapshot();const newKey=Object.keys(quizSaved).find(k=>k.includes('attempt:'));const oldKey=newKey.replace(zh.questionBankVersion+':','');quizSaved[oldKey]=quizSaved[newKey];delete quizSaved[newKey];quizSaved['raven:heat:'+zh.storageVersion+':notes']=JSON.stringify({'card-01-0':'Keep this note'});
w=mount(zh,'01','practice',quizSaved);assert.equal(document.querySelectorAll('input:checked').length,0);w=mount(zh,'01','',snapshot());assert.equal(document.querySelector('[data-heat-note]').value,'Keep this note');
// Blocked storage leaves activities functional.
w=mount(zh,'01');const ap=Object.getPrototypeOf(localStorage),saveItem=ap.setItem;ap.setItem=()=>{throw Error('blocked')};document.querySelector('[data-branch-choice="0"]').click();assert.equal(document.querySelector('[data-node]').dataset.node,'verified');assert.ok(document.querySelector('#heat-storage').textContent.includes('未允许保存'));ap.setItem=saveItem;
console.log('HEAT_ACTIVITY_DOM_PASS: every bilingual activity; branching, backtracking, terminal paths, corrections, persistence, reset isolation and quiz version migration.');


for(const data of [zh,en]){
 for(const module of data.modules.filter(m=>m.visual)){
  w=mount(data,module.slug);const v=module.visual;
  assert.equal(document.querySelectorAll('.heat-visual-frame').length,2);
  const section=document.querySelector('.heat-visual');assert.equal(section.closest('details').id,'skill-'+v.lessonId.replace('.','-'));
  const buttons=section.querySelectorAll('[data-visual-target]');buttons[1].click();
  assert.equal(section.querySelectorAll('.heat-visual-frame:not([hidden])').length,1);assert.equal(buttons[1].getAttribute('aria-pressed'),'true');
  assert.ok(section.querySelector('.heat-visual-frame:not([hidden])').textContent.includes(v.frames[1].caption));
  buttons[0].click();assert.equal(buttons[0].getAttribute('aria-pressed'),'true');
  assert.equal(new Set([...section.querySelectorAll('[id]')].map(e=>e.id)).size,section.querySelectorAll('[id]').length);
 }
 w=mount(data,'01');assert.equal(document.querySelector('.heat-scene-photo img').getAttribute('src'),'/assets/heat/arrival-hall.webp');assert.ok(document.querySelector('.heat-scene-photo img').getAttribute('alt'));
}
console.log('HEAT_VISUAL_DOM_PASS: 12 bilingual diagram states, exact lesson placement, captions, toggles, unique SVG IDs and arrival illustration.');

for(const data of [zh,en]){
 w=mount(data);assert.equal(document.querySelectorAll('.heat-module-photo').length,11);
 for(const m of data.modules){w=mount(data,m.slug);const image=document.querySelector('.heat-scene-photo img');assert.ok(image&&image.closest('details')===null);assert.equal(image.getAttribute('src'),m.sceneImage.src);assert.equal(document.querySelectorAll('.heat-look-points li').length,3);assert.ok(document.querySelector('#heat-scene-illustration').compareDocumentPosition(document.querySelector('.heat-foundation'))&w.Node.DOCUMENT_POSITION_FOLLOWING);if(m.visual){assert.ok(document.querySelector('.heat-visual').closest('details').open);document.querySelector('.heat-visual').closest('details').open=false;document.querySelector('.heat-picture-nav a[href^="#skill-"]').click();assert.ok(document.querySelector('.heat-visual').closest('details').open);}}
}
console.log('HEAT_IMAGE_VISIBILITY_PASS: 11 illustrated module cards, 11 expanded scene images, 6 open visual methods and direct picture navigation in both languages.');
// Automatic certificates are available only for a complete, passing final assessment.
for(const data of [zh,en]){
 for(const [slug,view] of [['',''],['11',''],['11','exam']]){
  w=mount(data,slug,view);assert.ok(document.querySelector('.heat-certificate-info'));assert.equal(document.querySelector('#heat-certificate-form'),null);
  assert.ok(!/Longbow|龙博闻|mailto:/.test(document.querySelector('.heat-certificate-info').innerHTML));
 }
 document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.equal(document.querySelector('#heat-certificate-form'),null);
 for(const q of data.questions.filter(q=>q.mode==='exam'))choose(q);
 document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 assert.ok(document.querySelector('#heat-certificate-form'));
 const generate=()=>document.querySelector('#heat-certificate-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 generate();assert.equal(document.querySelector('#heat-certificate-name').getAttribute('aria-invalid'),'true');
 document.querySelector('#heat-certificate-name').value='X'.repeat(81);generate();assert.equal(document.querySelector('#heat-certificate-name').getAttribute('aria-invalid'),'true');
 document.querySelector('#heat-certificate-name').value='  张 安  / Alex Chen ';generate();
 const cert=Object.values(snapshot()).map(v=>JSON.parse(v)).find(v=>v.certificate)?.certificate;assert.equal(cert.name,'张 安 / Alex Chen');assert.ok(restoreCertificate(cert));
 const svg=certificateSvg({...cert,name:'<img onerror="alert(1)"> & 张安'}, {percent:100,correct:50,total:50},data.version);assert.ok(svg.includes('Raven Long'));assert.ok(!svg.includes('<img'));assert.ok(svg.includes('&lt;img'));assert.ok(svg.includes(data.version));
 saved=snapshot();w=mount(data.lang==='zh'?en:zh,'11','exam',saved);assert.equal(document.querySelector('#heat-certificate-name').value,cert.name);
 document.querySelector('#heat-certificate-name').value='Alex Chen';generate();
 const changed=Object.values(snapshot()).map(v=>JSON.parse(v)).find(v=>v.certificate)?.certificate;assert.equal(changed.id,cert.id);assert.equal(changed.date,cert.date);assert.equal(changed.name,'Alex Chen');
 document.querySelector('#heat-retake').click();assert.equal(document.querySelector('#heat-certificate-form'),null);assert.equal(document.querySelector('.heat-certificate-preview'),null);
}
assert.equal(certificateName('  张安  Alex  '),'张安 Alex');assert.equal(restoreCertificate({name:'A',id:'bad',date:'2026-12-23'}),null);
const pdf=certificatePdf(new Uint8Array([255,216,255,217]));const ascii=new TextDecoder().decode(pdf);assert.ok(ascii.startsWith('%PDF-1.4'));assert.ok(ascii.includes('/MediaBox [0 0 841.89 595.28]'));
const xref=Number(ascii.match(/startxref\n(\d+)/)[1]);assert.equal(new TextDecoder().decode(pdf.slice(xref,xref+4)),'xref');
console.log('HEAT_CERTIFICATE_DOM_PASS: bilingual automatic generation, valid names, escaped SVG, Raven Long signature, persistent date and number, eligibility and PDF byte offsets.');
// Illustrated applications explain the decision and preserve a choice across languages.
let fieldSaved={};
for(const module of zh.modules)for(const lesson of module.lessons||[]){
 if(!lesson.fieldLesson)continue;w=mount(zh,module.slug,'',fieldSaved);
 const selector='[data-field-lesson="'+lesson.id+'"]',section=document.querySelector(selector);assert.ok(section.closest('details').open);assert.ok(section.querySelector('img').alt);
 section.querySelector('[data-field-choice="1"]').click();assert.equal(section.querySelector('.heat-field-feedback').textContent,lesson.fieldLesson.check.options[1].feedback);
 fieldSaved=snapshot();w=mount(en,module.slug,'',fieldSaved);const el=document.querySelector(selector),english=en.modules.find(m=>m.slug===module.slug).lessons.find(l=>l.id===lesson.id).fieldLesson;
 assert.equal(el.querySelector('[data-field-choice="1"]').getAttribute('aria-pressed'),'true');assert.equal(el.querySelector('.heat-field-feedback').textContent,english.check.options[1].feedback);
 el.querySelector('[data-field-choice="0"]').click();assert.equal(el.querySelector('.heat-field-feedback').textContent,english.check.options[0].feedback);
 el.querySelector('.heat-field-reset').click();assert.ok(el.querySelector('.heat-field-feedback').hidden);assert.equal(el.querySelectorAll('[aria-pressed="true"]').length,0);
 el.closest('details').open=false;document.querySelector('.heat-field-nav a[href="#skill-'+lesson.id.replace('.','-')+'"]').click();assert.ok(el.closest('details').open);
}
for(const data of [zh,en]){w=mount(data);assert.equal(document.querySelectorAll('.heat-learning-focus a').length,5)}
console.log('HEAT_URBAN_DOM_PASS: 9 expanded diagrams, specific feedback, bilingual persistence, reset, navigation and overview discovery.');

// Tasks require the learner's own response before explaining; drafts and feedback survive language changes.
let labSaved={};
for(const module of zh.modules){
 w=mount(zh,module.slug,'',labSaved);assert.ok(document.querySelector('.heat-learning-plan'));assert.equal(document.querySelector('.heat-lab-feedback'),null);
 const a=module.independentLab;
 for(let i=0;i<a.tasks.length;i++){
  document.querySelector('[data-lab-step="'+i+'"]').click();const q=a.tasks[i];
  const submit=()=>document.querySelector('#heat-lab-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  submit();assert.ok(document.querySelector('#heat-lab-error').textContent);
  if(q.type==='order'){for(const el of document.querySelectorAll('[data-rank]')){el.value='0';el.dispatchEvent(new w.Event('change',{bubbles:true}))}submit();assert.ok(document.querySelector('#heat-lab-error').textContent,'Repeated sequence step rejected');
   q.answer.forEach((v,j)=>{const el=document.querySelector('[data-rank="'+j+'"]');el.value=String(v);el.dispatchEvent(new w.Event('change',{bubbles:true}))});
  }else for(const v of Array.isArray(q.answer)?q.answer:[q.answer])document.querySelector('#heat-lab-form input[value="'+v+'"]').click();
  submit();assert.ok(document.querySelector('.heat-lab-feedback').textContent.includes(q.explanation));assert.equal(document.querySelector('.heat-lab-demo').open,false,'Demonstration is optional after response');
 }
 labSaved=snapshot();w=mount(en,module.slug,'',labSaved);assert.ok(document.querySelector('.heat-lab-feedback').textContent.includes(en.modules.find(m=>m.slug===module.slug).independentLab.tasks[2].explanation));
 document.querySelector('[data-lab-reset]').click();assert.equal(document.querySelector('.heat-lab-feedback'),null);assert.equal(document.querySelectorAll('#heat-lab-form input:checked').length,0);
}
w=mount(zh,'11','exam');const before=[...document.querySelectorAll('.heat-question')].map(e=>e.id.slice(9));for(const q of zh.questions.filter(q=>q.mode==='exam'))choose(q);
document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));
saved=snapshot();w=mount(en,'11','exam',saved);assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));document.querySelector('#heat-retake').click();assert.ok([...document.querySelectorAll('.heat-question')].every(e=>!before.includes(e.id.slice(9))));
for(const q of en.questions.filter(q=>q.mode==='exam'))choose(q);document.querySelector('#heat-question-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(document.querySelector('#heat-result').textContent.includes('100%'));
w=mount(zh,'05');saved=snapshot();w=mount(en,'','',saved);assert.ok(document.querySelector('#heat-resume a').getAttribute('href').includes('/05/'));
for(const data of [zh,en])for(const slug of ['05','06','09']){w=mount(data,slug);assert.equal(document.querySelectorAll('.heat-operation-strip article').length,3);}
console.log('HEAT_SIX_REVISIONS_DOM_PASS: 33 tasks, gated demonstrations, mixed grading, new retake questions, bilingual restoration, resume and operation diagrams.');
current.window.close();
console.log('HEAT_DOM_PASS: guided scenes, specific feedback, acceptable alternatives, practice explanations, search, notes persistence, language continuity, printing, incomplete-submit guard, marking, feedback, wrong-answer review, retake, per-module thresholds, storage failure and full app boot.');
