import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';

const base=process.env.HEAT_URL||'https://www.ravenlong.com';
const expected={zh:{'01':[4],'02':[4],'05':[4],'06':[4],'10':[4],'11':[3]},en:{'01':[4],'02':[4],'05':[4],'06':[4],'10':[4],'11':[3]}};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,12);
const expectedHeat='heat-course.'+digest(readFileSync('assets/heat-course.mjs'))+'.mjs';
const expectedData=['zh','en'].map(lang=>digest(readFileSync('content/training-'+lang+'.json')));
let ready=false;
for(let i=1;i<=48;i++){
 try{
  const res=await fetch(base+'/assets/app.js?heat-check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
  const source=await res.text();
  const course=await fetch(base+'/content/training-zh.json?heat-check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)}).then(r=>r.json());
  const rendererResponse=await fetch(base+'/assets/'+expectedHeat,{cache:'no-store',signal:AbortSignal.timeout(15000)});
  const renderer=await rendererResponse.text();
  ready=res.ok&&source.includes(expectedHeat)&&expectedData.every(revision=>source.includes(revision))&&course.version==='2026-12-28.1'&&rendererResponse.ok&&('heat-course.'+digest(renderer)+'.mjs')===expectedHeat;
  console.log('HEAT_APP_DEPLOY_CHECK',i,ready);
  if(ready)break;
 }catch(e){console.log('HEAT_APP_DEPLOY_RETRY',i,String(e).slice(0,100));}
 await new Promise(resolve=>setTimeout(resolve,5000));
}
assert.ok(ready,'HEAT course table renderer is not yet deployed');
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 // Simulate the deployment race that previously left an old HTML entry script missing.
 const recovery=await browser.newPage();let blocked=0,recovered=0;
 await recovery.route(/\/assets\/app\.[a-f0-9]+\.js(?:\?|$)/,route=>{blocked++;return route.abort('failed')});
 recovery.on('request',request=>{if(/\/assets\/app\.js\?fresh=/.test(request.url()))recovered++});
 await recovery.goto(base+'/training/zh/02/',{waitUntil:'domcontentloaded',timeout:60000});
 await recovery.locator('#heat-guided').waitFor({timeout:30000});
 assert.equal(blocked,1);assert.equal(recovered,1);await recovery.close();
 console.log('HEAT_ENTRY_SCRIPT_RECOVERY_PASS');
 const desktop=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 desktop.on('pageerror',error=>console.log('HEAT_PAGE_ERROR',String(error)));
 desktop.on('console',message=>{if(message.type()==='error')console.log('HEAT_CONSOLE_ERROR',message.text())});
 desktop.on('response',response=>{if(response.status()>=400)console.log('HEAT_HTTP_ERROR',response.status(),response.url())});
 // Follow the new lesson on the published site, including alternative choices and state restoration.
 await desktop.goto(base+'/training/zh/01/',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('#heat-guided').waitFor();
 assert.equal(await desktop.locator('[data-heat-studied]').count(),0);
 await desktop.locator('[data-heat-decision="verify"][data-choice="1"]').click();
 assert.ok((await desktop.locator('#decision-feedback-verify').innerText()).includes('还需要'));
 await desktop.locator('[data-heat-decision="verify"][data-choice="0"]').click();
 assert.ok((await desktop.locator('#decision-feedback-verify').innerText()).includes('可行'));
 await desktop.locator('.heat-scene-nav [data-heat-stage="1"]').click();
 await desktop.locator('[data-heat-decision="alternative"][data-choice="1"]').click();
 await desktop.goto(base+'/training/en/01/',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('#scene-route').waitFor();
 assert.ok((await desktop.locator('#decision-feedback-alternative').innerText()).includes('also workable'));
 await desktop.locator('#heat-guided-reset').click();
 assert.ok(await desktop.locator('#scene-arrival').isVisible());
 console.log('HEAT_GUIDED_LESSON_PASS');
 for(const lang of ['zh','en'])for(const slug of ['02','03','04','05','06','07','08','09','10','11']){
  await desktop.goto(base+'/training/'+lang+'/'+slug+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await desktop.locator('#heat-guided').waitFor();
  assert.equal(await desktop.locator('.heat-facilitator,#heat-observer,.course-data-table').count(),0);
  assert.equal(await desktop.locator('.heat-foundation article').count(),2);
  await desktop.locator('.heat-scene-photo img').waitFor();await desktop.waitForFunction(()=>{const i=document.querySelector('.heat-scene-photo img');return i?.complete&&i.naturalWidth>0});
  assert.equal(await desktop.locator('.heat-look-points li').count(),3);
  await desktop.locator('[data-heat-decision]:visible').first().click();
  assert.ok(await desktop.locator('.heat-choice-feedback:visible').first().isVisible());
  await desktop.locator('.heat-scene-nav [data-heat-stage="1"]').click();
  assert.equal(await desktop.locator('.heat-scene:visible').count(),1);
  await desktop.locator('#heat-guided-reset').click();
 }
 console.log('HEAT_ALL_GUIDED_MODULES_PASS');
 for(const lang of ['zh','en']){
  const course=await fetch(base+'/content/training-'+lang+'.json').then(r=>r.json());
  for(const m of course.modules.filter(m=>m.lessons?.some(l=>l.fieldLesson))){
   await desktop.goto(base+'/training/'+lang+'/'+m.slug+'/',{waitUntil:'domcontentloaded',timeout:60000});await desktop.locator('.heat-field-lesson').first().waitFor();
   for(const l of m.lessons.filter(l=>l.fieldLesson)){
    const section=desktop.locator('[data-field-lesson="'+l.id+'"]');await section.scrollIntoViewIfNeeded();await section.locator('img').evaluate(i=>i.decode());
    await section.locator('[data-field-choice="1"]').click();assert.equal(await section.locator('.heat-field-feedback').innerText(),l.fieldLesson.check.options[1].feedback);
    await section.locator('[data-field-choice="0"]').click();assert.equal(await section.locator('.heat-field-feedback').innerText(),l.fieldLesson.check.options[0].feedback);
   }
  }
 }
 console.log('HEAT_URBAN_APPLICATIONS_LIVE_PASS');

 // Each activity type works on the deployed site and keeps its state across language changes.
 await desktop.goto(base+'/training/zh/05/',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('#heat-activity-reset').waitFor();await desktop.locator('#heat-activity-reset').click();
 await desktop.locator('[data-branch-choice="0"]').click();assert.equal(await desktop.locator('[data-node]').getAttribute('data-node'),'return');
 await desktop.locator('#heat-activity-back').click();await desktop.locator('[data-branch-choice="1"]').click();assert.equal(await desktop.locator('[data-node]').getAttribute('data-node'),'stay');
 await desktop.goto(base+'/training/en/05/',{waitUntil:'domcontentloaded',timeout:60000});await desktop.locator('[data-node="stay"]').waitFor();
 await desktop.goto(base+'/training/zh/03/',{waitUntil:'domcontentloaded',timeout:60000});await desktop.locator('#heat-activity-form').waitFor();
 await desktop.locator('#heat-activity-reset').click();await desktop.locator('#heat-activity-form button[type="submit"]').click();assert.ok((await desktop.locator('#heat-activity-error').innerText()).length>0);
 for(const el of await desktop.locator('[data-activity-item]').all())await el.selectOption('0');
 await desktop.locator('#heat-activity-form button[type="submit"]').click();assert.equal(await desktop.locator('.heat-activity-feedback').count(),4);
 await desktop.goto(base+'/training/en/03/',{waitUntil:'domcontentloaded',timeout:60000});await desktop.locator('.heat-activity-feedback').first().waitFor();
 await desktop.goto(base+'/training/zh/09/',{waitUntil:'domcontentloaded',timeout:60000});await desktop.locator('#heat-activity-form').waitFor();
 await desktop.locator('#heat-activity-reset').click();await desktop.locator('[data-activity-item]').first().check();await desktop.locator('#heat-activity-form button[type="submit"]').click();assert.equal(await desktop.locator('.heat-activity-feedback').count(),4);
 console.log('HEAT_INDEPENDENT_ACTIVITIES_LIVE_PASS');

 // Exercise the published assessment and search, independently of unrelated site pages.
 await desktop.goto(base+'/training/zh/',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('#heat-search').waitFor();
 assert.ok(await desktop.locator('.heat-certificate-info').isVisible());assert.equal(await desktop.locator('.heat-module').count(),11);assert.equal(await desktop.locator('.heat-module-photo').count(),11);
 await desktop.locator('#heat-search').fill('失联');
 const matched=await desktop.locator('.heat-module:visible').count();assert.ok(matched>0&&matched<11);
 await desktop.goto(base+'/training/zh/01/?view=practice',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('.heat-question').first().waitFor();
 assert.equal(await desktop.locator('.heat-question').count(),15);
 await desktop.locator('#heat-submit').click();
 assert.ok((await desktop.locator('#heat-quiz-error').innerText()).length>0);
 await desktop.locator('.heat-question').first().locator('input').first().check();
 await desktop.locator('[data-heat-explain]').first().click();
 assert.equal(await desktop.locator('.heat-feedback').count(),1);
 for(const field of await desktop.locator('.heat-question').all())await field.locator('input').first().check();
 await desktop.locator('#heat-submit').click();
 await desktop.locator('#heat-result').waitFor();assert.equal(await desktop.locator('.heat-feedback').count(),15);
 await desktop.goto(base+'/training/en/01/?view=practice',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('#heat-result').waitFor();assert.equal(await desktop.locator('.heat-feedback').count(),15);
 await desktop.locator('#heat-retake').click();assert.equal(await desktop.locator('input:checked').count(),0);
 await desktop.goto(base+'/training/en/11/?view=exam',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('.heat-question').first().waitFor();assert.equal(await desktop.locator('.heat-question').count(),50);
 assert.ok(await desktop.locator('.heat-certificate-info').isVisible());assert.equal(await desktop.locator('#heat-certificate-form').count(),0);
 const examData=await fetch(base+'/content/training-en.json').then(r=>r.json());
 const attemptIds=await desktop.locator('.heat-question').evaluateAll(es=>es.map(e=>e.id.slice(9)));
 for(const q of examData.questions.filter(q=>attemptIds.includes(q.id))){const field=desktop.locator('#question-'+q.id);if(q.type==='order'){for(let i=0;i<q.answer.length;i++)await field.locator('[data-rank="'+i+'"]').selectOption(String(q.answer[i]));}else for(const a of Array.isArray(q.answer)?q.answer:[q.answer])await field.locator('input[value="'+a+'"]').check();}
 await desktop.locator('#heat-submit').click();await desktop.locator('#heat-certificate-form').waitFor();
 await desktop.locator('#heat-certificate-form button').click();assert.equal(await desktop.locator('#heat-certificate-name').getAttribute('aria-invalid'),'true');
 await desktop.locator('#heat-certificate-name').fill('张安 / Alex Chen');await desktop.locator('#heat-certificate-form button').click();
 await desktop.locator('[data-certificate-download="pdf"]').waitFor();
 const svg=decodeURIComponent((await desktop.locator('.heat-certificate-preview').getAttribute('src')).split(',').slice(1).join(','));assert.ok(svg.includes('Raven Long'));assert.ok(svg.includes('张安 / Alex Chen'));assert.ok(!svg.includes('Longbow'));
 for(const ext of ['pdf','png']){
  const pending=desktop.waitForEvent('download');await desktop.locator('[data-certificate-download="'+ext+'"]').click();const download=await pending;
  assert.ok(download.suggestedFilename().endsWith('.'+ext));const bytes=readFileSync(await download.path());assert.ok(bytes.length>20000);
  if(ext==='pdf'){assert.equal(bytes.subarray(0,8).toString(),'%PDF-1.4');const start=Number(bytes.toString('latin1').match(/startxref\n(\d+)/)[1]);assert.equal(bytes.subarray(start,start+4).toString(),'xref')}else assert.equal(bytes.subarray(1,4).toString(),'PNG');
 }
 await desktop.goto(base+'/training/zh/11/?view=exam',{waitUntil:'domcontentloaded',timeout:60000});await desktop.locator('[data-certificate-download="pdf"]').waitFor();assert.equal(await desktop.locator('#heat-certificate-name').inputValue(),'张安 / Alex Chen');
 const certificateState=await desktop.context().storageState();
 await desktop.locator('#heat-retake').click();assert.equal(await desktop.locator('#heat-certificate-form').count(),0);const retryIds=await desktop.locator('.heat-question').evaluateAll(es=>es.map(e=>e.id.slice(9)));assert.ok(retryIds.every(id=>!attemptIds.includes(id)));console.log('HEAT_RETAKE_NEW_QUESTIONS_PASS');
 console.log('HEAT_LIVE_ASSESSMENT_PASS');console.log('HEAT_AUTO_CERTIFICATE_LIVE_PASS');
 const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,storageState:certificateState});
 await phone.goto(base+'/training/zh/11/?view=exam',{waitUntil:'domcontentloaded',timeout:60000});await phone.locator('[data-certificate-download="pdf"]').waitFor();
 assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Certificate fits mobile');
 await phone.locator('#heat-certificate-name').fill('张安');assert.equal(await phone.locator('#heat-certificate-output').isVisible(),false);await phone.locator('#heat-certificate-form button').click();await phone.locator('[data-certificate-download="pdf"]').waitFor();
 console.log('HEAT_AUTO_CERTIFICATE_MOBILE_PASS');
 for(const slug of ['01','02','03','05','06','10']){
  await phone.goto(base+'/training/zh/'+slug+'/',{waitUntil:'domcontentloaded',timeout:60000});await phone.locator('.heat-field-lesson').first().waitFor();
  for(const section of await phone.locator('.heat-field-lesson').all()){await section.scrollIntoViewIfNeeded();await section.locator('img').evaluate(i=>i.decode());await section.locator('[data-field-choice="0"]').click();assert.ok(await section.locator('.heat-field-feedback').isVisible());}
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Urban diagrams fit mobile '+slug);
 }
 console.log('HEAT_URBAN_MOBILE_PASS');
 for(const lang of ['zh','en']){
  const data=await fetch(base+'/content/training-'+lang+'.json').then(r=>r.json());
  for(const m of data.modules){await phone.goto(base+'/training/'+lang+'/'+m.slug+'/',{waitUntil:'domcontentloaded',timeout:60000});await phone.locator('#heat-lab-form').waitFor();
   for(let i=0;i<m.independentLab.tasks.length;i++){const q=m.independentLab.tasks[i];await phone.locator('[data-lab-step="'+i+'"]').click();
    if(q.type==='order'){for(let j=0;j<q.answer.length;j++)await phone.locator('#heat-lab-form [data-rank="'+j+'"]').selectOption(String(q.answer[j]));}
    else for(const v of Array.isArray(q.answer)?q.answer:[q.answer])await phone.locator('#heat-lab-form input[value="'+v+'"]').check();
    await phone.locator('#heat-lab-form button[type="submit"]').click();assert.ok((await phone.locator('.heat-lab-feedback').innerText()).includes(q.explanation));
   }
   assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Independent task fits phone '+lang+'/'+m.slug);
  }
 }
 console.log('HEAT_SIX_REVISIONS_LIVE_PASS');


 for(const lang of ['zh','en'])for(const slug of ['01','02','05','08','09','11']){
  await phone.goto(base+'/training/'+lang+'/'+slug+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await phone.locator('#heat-guided').waitFor();
  await phone.waitForFunction(()=>{const i=document.querySelector('.heat-scene-photo img');return i?.complete&&i.naturalWidth>0});
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Guided lesson fits mobile '+lang);
  await phone.locator('[data-heat-decision]:visible').first().click();
  assert.ok(await phone.locator('.heat-choice-feedback:visible').first().isVisible());
  await phone.locator('#heat-activity').scrollIntoViewIfNeeded();
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Independent activity fits mobile '+lang+'/'+slug);
  if(await phone.locator('[data-branch-choice]').count())await phone.locator('[data-branch-choice]').first().click();
 }

 await phone.goto(base+'/training/zh/01/?view=practice',{waitUntil:'domcontentloaded',timeout:60000});
 await phone.locator('.heat-question').first().waitFor();
 assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Mobile questions fit the viewport');
 assert.equal(await phone.locator('.heat-question').count(),15);

 for(const lang of ['zh','en'])for(const slug of ['02','03','05','06','09','10']){
  await phone.goto(base+'/training/'+lang+'/'+slug+'/',{waitUntil:'domcontentloaded',timeout:60000});await phone.locator('.heat-visual').waitFor({state:'attached'});
  const lesson=phone.locator('.heat-lesson').filter({has:phone.locator('.heat-visual')});
  if(!(await lesson.getAttribute('open'))&&await lesson.getAttribute('open')===null)await lesson.locator('summary').click();
  await phone.locator('[data-visual-target]').nth(1).click();assert.equal(await phone.locator('.heat-visual-frame:visible').count(),1);
  assert.equal(await phone.locator('[data-visual-target]').nth(1).getAttribute('aria-pressed'),'true');
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Visual fits mobile '+lang+'/'+slug);
 }
 await phone.goto(base+'/training/zh/01/',{waitUntil:'domcontentloaded',timeout:60000});await phone.locator('.heat-scene-photo img').scrollIntoViewIfNeeded();
 await phone.waitForFunction(()=>{const i=document.querySelector('.heat-scene-photo img');return i?.complete&&i.naturalWidth>0});
 console.log('HEAT_VISUAL_LIVE_PASS');
 console.log('HEAT_SELF_PACED_BROWSER_AUDIT_PASS');
}finally{
 await browser.close();
}
