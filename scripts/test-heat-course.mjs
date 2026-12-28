import {validAnswer,rightAnswer} from '../assets/heat/learning-lab.mjs';
const wrongAnswer=q=>q.type==='multi'?[2]:q.type==='order'?[...q.answer].reverse():(q.answer+1)%q.options.length;
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectQuestions,gradeQuestions,shuffle,restoreAttempt,restoreGuided,renderHeat} from '../assets/heat-course.mjs';
const courses=['zh','en'].map(lang=>JSON.parse(readFileSync('content/training-'+lang+'.json','utf8')));
for(const c of courses){
 assert.equal(c.version,'2026-12-28.1');assert.equal(c.modules.length,11);assert.equal(c.modules.flatMap(m=>m.lessons||[]).length,80);
 assert.equal(c.questions.length,250);assert.equal(new Set(c.questions.map(q=>q.id)).size,250);
 assert.equal(new Set(c.questions.map(q=>q.prompt)).size,250,'No duplicate question stems');
 const lessons=new Set(c.modules.flatMap(m=>(m.lessons||[]).map(l=>l.id)));
 for(const m of c.modules.slice(0,10)){
  assert.equal(m.lessons.length,8);assert.ok(!m.criteria&&!m.practical);assert.ok(m.fieldCard.length>=6);
  assert.equal(c.questions.filter(q=>q.module===m.slug&&q.mode==='practice').length,15);
  assert.equal(c.questions.filter(q=>q.module===m.slug&&q.mode==='exam').length,10);
  for(const l of m.lessons){assert.ok(l.text.length>70&&!Object.hasOwn(l,'task')&&l.workedExample?.action);assert.ok(c.questions.some(q=>q.lessonId===l.id))}
 }
 for(const q of c.questions){assert.ok(['single','multi','order'].includes(q.type));if(q.feedback){assert.equal(q.feedback.length,q.options.length);assert.ok(q.feedback.every(Boolean));}assert.ok(lessons.has(q.lessonId));assert.ok(q.prompt&&q.explanation);assert.ok(q.options.length>=3);assert.equal(new Set(q.options).size,q.options.length);assert.ok(validAnswer(q,q.answer))}
 assert.ok(!JSON.stringify(c.modules).includes('quiz.ravenlong.com'),'All course assessment links are integrated');
 assert.ok(!/矿区|矿山|矿业|mine commissioning/.test(JSON.stringify(c.modules)),'General-audience curriculum');
 const exam=selectQuestions(c,'exam','11',()=>0.35),correct=Object.fromEntries(exam.map(q=>[q.id,q.answer]));
 assert.equal(exam.length,50);assert.equal(gradeQuestions(exam,correct,c.programme).passed,true);
 const oneMissing={...correct};delete oneMissing[exam[0].id];assert.equal(gradeQuestions(exam,oneMissing,c.programme).passed,false);
 assert.equal(gradeQuestions([],{},c.programme).passed,false);
 const domainFailure={...correct};for(const q of exam.filter(q=>q.module==='01').slice(0,3))domainFailure[q.id]=wrongAnswer(q);
 const fail=gradeQuestions(exam,domainFailure,c.programme);assert.equal(fail.percent,94);assert.equal(fail.passed,false);assert.deepEqual(fail.gaps,['01']);
 const threshold={...correct};for(let n=1;n<=10;n++){const q=exam.find(q=>q.module===String(n).padStart(2,'0'));threshold[q.id]=wrongAnswer(q)}assert.equal(gradeQuestions(exam,threshold,c.programme).passed,true);
 const practice=selectQuestions(c,'practice','05',()=>0.5);assert.equal(practice.length,15);assert.ok(practice.every(q=>q.module==='05'));
 const attempt={order:exam.map(q=>q.id),options:Object.fromEntries(exam.map(q=>[q.id,shuffle(q.options.map((_,i)=>i),()=>0)])),answers:correct,submitted:true};
 assert.deepEqual(restoreAttempt(attempt,exam),attempt);assert.equal(restoreAttempt({...attempt,order:[...attempt.order.slice(1),attempt.order[1]]},exam),null);
 const corrupt=structuredClone(attempt);corrupt.options[exam[0].id]=[0,0,0];assert.equal(restoreAttempt(corrupt,exam),null);
 const partial=structuredClone(attempt);partial.answers[exam[0].id]=999;assert.equal(restoreAttempt(partial,exam).submitted,false);
 const html=renderHeat({data:c,lang:c.lang,slug:'01',richBody:s=>s});assert.ok(html.includes('skill-01-1')&&html.includes('data-heat-note'));
 assert.ok(!html.includes('data-heat-studied')&&!html.includes('heat-task'));
 const guided=c.modules[0].guided;assert.equal(guided.stages.length,3);assert.equal(guided.stages.flatMap(s=>s.decisions).length,6);
 for(const stage of guided.stages){assert.ok(stage.documents.length>=3&&stage.dialogue.length>=2&&stage.teaching.length>=2);for(const d of stage.decisions){assert.ok(lessons.has(d.lessonId));assert.ok(d.options.every(o=>o.feedback.length>30));assert.ok(d.options.some(o=>o.supported))}}
 assert.ok(guided.stages.flatMap(s=>s.decisions).some(d=>d.options.filter(o=>o.supported).length===2),'Some decisions accept different supported actions');
 assert.deepEqual(restoreGuided({stage:999,answers:{verify:99,unknown:0}},guided),{stage:0,answers:{}});
 assert.ok(html.includes('heat-guided')&&html.includes('heat-map-desc'));
 for(const module of c.modules){
 const g=module.guided;assert.ok(g&&g.stages.length>=2);assert.ok(g.mapLabels||g.presentation?.items.length===3);
 for(const stage of g.stages){assert.equal(stage.documents.length,3);assert.ok(stage.teaching.length>=2&&stage.dialogue.length>=2);for(const d of stage.decisions){assert.ok(lessons.has(d.lessonId));assert.ok(d.options.length>=3&&d.options.some(o=>o.supported));assert.ok(d.options.every(o=>o.feedback.length>=15));}}
 const page=renderHeat({data:c,lang:c.lang,slug:module.slug,richBody:s=>s});assert.ok(!/data-heat-studied|heat-task|heat-facilitator|heat-observer/.test(page))}

 const quiz=renderHeat({data:c,lang:c.lang,slug:'11',view:'exam',richBody:s=>s});assert.ok(quiz.includes('data-mode="exam"'));
 const xss=structuredClone(c);xss.modules[0].lessons[0].text='<img src=x onerror=alert(1)>';assert.ok(!renderHeat({data:xss,lang:c.lang,slug:'01',richBody:s=>s}).includes('<img src=x'));
}
assert.deepEqual(courses[0].modules[0].guided.stages.map(s=>[s.id,s.decisions.map(d=>[d.id,d.lessonId,d.options.map(o=>o.supported)])]),courses[1].modules[0].guided.stages.map(s=>[s.id,s.decisions.map(d=>[d.id,d.lessonId,d.options.map(o=>o.supported)])]));
assert.deepEqual(courses[0].questions.map(q=>[q.id,q.lessonId,q.module,q.mode,q.type,q.answer,q.options.length]),courses[1].questions.map(q=>[q.id,q.lessonId,q.module,q.mode,q.type,q.answer,q.options.length]));
const src=readFileSync('assets/app.js','utf8');assert.ok(src.includes('initHeat({data:trainingData'));assert.ok(src.includes("const TRAINING_DATA_REVISIONS={zh:'',en:''};"));
console.log('HEAT_COURSE_PASS: bilingual 80 skills, 150 practice, 100 exam pool / 50 per attempt; grading thresholds, module minimums, incomplete attempts, shuffling, restoration, escaping and skill links verified.');

for(let i=0;i<11;i++)assert.deepEqual(courses[0].modules[i].guided.stages.map(s=>[s.id,s.decisions.map(d=>[d.id,d.lessonId,d.options.map(o=>o.supported)])]),courses[1].modules[i].guided.stages.map(s=>[s.id,s.decisions.map(d=>[d.id,d.lessonId,d.options.map(o=>o.supported)])]));

for(const c of courses){assert.equal(c.storageVersion,'2026-12-21.2');assert.ok(!/教员带练|Instructor-led practice/.test(renderHeat({data:c,lang:c.lang,richBody:s=>s})));}

for(const c of courses){
 for(const m of c.modules){
  assert.equal(m.foundation.items.length,2);
  assert.ok(m.foundation.items.every(i=>i.term&&i.meaning&&i.example));
  const html=renderHeat({data:c,lang:c.lang,slug:m.slug,richBody:s=>s});
  assert.ok(html.indexOf('class="heat-foundation"')<html.indexOf('id="heat-guided"'),'Explain before asking for a decision');
 }
 assert.ok(!/改变暴露位置|外部暴露|完整接收链路|整条链路|first change your exposure|complete receiving chain/.test(JSON.stringify(c)));
}

// Activity graphs are finite, complete and bilingual; decision paths cannot restore arbitrary node IDs.
const {restoreActivity}=await import('../assets/heat-course.mjs');
for(const c of courses){
 assert.equal(c.questionBankVersion,'2026-12-28.1');
 assert.deepEqual(c.modules.reduce((r,m)=>(r[m.activity.type]=(r[m.activity.type]||0)+1,r),{}),{branch:3,classify:6,select:2});
 for(const m of c.modules){const a=m.activity;assert.ok(a.title&&a.intro&&a.lessonId);assert.ok(c.modules.flatMap(m=>m.lessons||[]).some(l=>l.id===a.lessonId));
  if(a.type==='branch'){
   const nodes=new Map(a.nodes.map(n=>[n.id,n]));assert.equal(nodes.size,a.nodes.length);const reached=new Set();
   function walk(id,path=[]){assert.ok(nodes.has(id),'Branch targets exist');assert.ok(!path.includes(id),'No branch loops');reached.add(id);const n=nodes.get(id);assert.ok(n.title&&n.body);for(const o of n.options){assert.ok(o.text&&o.feedback);walk(o.next,[...path,id])}}
   walk(a.start);assert.equal(reached.size,nodes.size,'All nodes reachable');
   assert.deepEqual(restoreActivity({trail:[999],node:'done'},a),{trail:[]});
   assert.deepEqual(restoreActivity({trail:[0,999]},a),{trail:[0]});
  }else{assert.equal(a.items.length,4);assert.equal(new Set(a.items.map(i=>i.id)).size,4);for(const i of a.items){assert.ok(i.text&&i.feedback);if(a.type==='classify')assert.ok(Number.isInteger(i.answer)&&a.categories[i.answer]);else assert.equal(typeof i.required,'boolean')}assert.equal(restoreActivity({answers:{unknown:0},checked:true},a).checked,a.type==='select');}
  const malicious=structuredClone(c);malicious.modules.find(x=>x.slug===m.slug).activity.title='<img src=x onerror=alert(1)>';
  assert.ok(!renderHeat({data:malicious,lang:c.lang,slug:m.slug,richBody:s=>s}).includes('<img src=x'));
 }
}
const activityShape=a=>a.type==='branch'?[a.type,a.start,a.nodes.map(n=>[n.id,n.options.map(o=>o.next)])]:[a.type,a.items.map(i=>[i.id,i.answer,i.required]),a.categories?.length];
assert.deepEqual(courses[0].modules.map(m=>activityShape(m.activity)),courses[1].modules.map(m=>activityShape(m.activity)));
console.log('HEAT_ACTIVITY_CONTENT_PASS: 3 finite branching cases, 6 classifications, 2 selections; bilingual graphs, valid references and stored state checked.');

for(const c of courses){assert.equal(new Set(c.modules.map(m=>m.sceneImage.src)).size,11);for(const m of c.modules){assert.ok(m.sceneImage.title&&m.sceneImage.alt&&m.sceneImage.caption&&m.sceneImage.notice);assert.equal(m.sceneImage.points.length,3);assert.ok(readFileSync('.'+m.sceneImage.src).length>1000);}}

for(const c of courses){
 const illustrated=c.modules.flatMap(m=>m.lessons||[]).filter(l=>l.fieldLesson);assert.equal(illustrated.length,9);
 for(const l of illustrated){const f=l.fieldLesson;assert.ok(f.title&&f.diagram.alt&&f.diagram.caption);assert.equal(f.steps.length,3);assert.equal(f.check.options.length,3);assert.ok(f.check.options.every(o=>o.text&&o.feedback));assert.ok(Number.isInteger(f.check.answer)&&f.check.options[f.check.answer]);const svg=readFileSync('.'+f.diagram.src,'utf8');assert.ok(svg.includes('<svg')&&svg.includes('<title')&&svg.includes('<desc'));assert.ok(!/<script\b|<foreignObject\b|https?:/.test(svg.replace('http://www.w3.org/2000/svg','')));}
 assert.ok(!/UF PRO|UFpro|Kevin Estela|Luka Zoren/.test(JSON.stringify(c.modules)));
}
assert.deepEqual(courses[0].modules.flatMap(m=>m.lessons||[]).filter(l=>l.fieldLesson).map(l=>[l.id,l.fieldLesson.check.answer,l.fieldLesson.check.options.length]),courses[1].modules.flatMap(m=>m.lessons||[]).filter(l=>l.fieldLesson).map(l=>[l.id,l.fieldLesson.check.answer,l.fieldLesson.check.options.length]));
console.log('HEAT_URBAN_CONTENT_PASS: 9 bilingual illustrated applications, safe SVGs, matching feedback and curriculum placement.');

for(const c of courses){
 const first=selectQuestions(c,'exam','11',()=>.2),second=selectQuestions(c,'exam','11',()=>.2,first.map(q=>q.id));
 assert.equal(second.length,50);assert.ok(second.every(q=>!first.some(a=>a.id===q.id)),'Retake changes every question with a 100-question bank');
 for(const module of c.modules){assert.equal(module.learningGoals.length,3);const a=module.independentLab;assert.equal(a.tasks.length,3);assert.ok(a.context&&a.labels.length===4);for(const q of a.tasks){assert.ok(validAnswer(q,q.answer));assert.ok(q.explanation&&q.demonstration);assert.ok(rightAnswer(q,q.answer));}assert.ok(!/让学习者|要求学员|让参加者|演练每轮/.test(JSON.stringify(module.lessons)));}
 assert.equal(c.questions.filter(q=>q.type==='multi').length,10);assert.equal(c.questions.filter(q=>q.type==='order').length,10);
 for(const q of c.questions.filter(q=>q.type!=='single')){assert.equal(rightAnswer(q,wrongAnswer(q)),false);assert.equal(validAnswer(q,[0,0,0]),false);if(q.type==='multi'){assert.equal(rightAnswer(q,[...q.answer].reverse()),true);assert.equal(rightAnswer(q,[...q.answer,2]),false)}else assert.equal(validAnswer(q,[0,null,2]),false);}
 const hostile=structuredClone(c);hostile.modules[0].independentLab.context='<img src=x onerror=alert(1)>';assert.ok(!renderHeat({data:hostile,lang:c.lang,slug:'01',richBody:s=>s}).includes('<img src=x'));
}
assert.deepEqual(courses[0].modules.map(m=>m.independentLab.tasks.map(q=>[q.type,q.answer])),courses[1].modules.map(m=>m.independentLab.tasks.map(q=>[q.type,q.answer])));
console.log('HEAT_SIX_REVISIONS_CONTENT_PASS: independent tasks, mixed assessment, non-repeating retakes, bilingual correspondence and escaping.');
