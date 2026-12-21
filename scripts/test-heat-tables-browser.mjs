import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.HEAT_URL||'https://www.ravenlong.com';
const expected={zh:{'01':[4],'02':[4],'05':[4],'06':[4],'10':[4],'11':[3]},en:{'01':[4],'02':[4],'05':[4],'06':[4],'10':[4],'11':[3]}};
let ready=false;
for(let i=1;i<=48;i++){
 try{
  const res=await fetch(base+'/assets/app.js',{cache:'no-store',signal:AbortSignal.timeout(15000)});
  const source=await res.text();
  const course=await fetch(base+'/content/training-zh.json?heat-check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)}).then(r=>r.json());
  ready=res.ok&&source.includes('renderHeat')&&course.version==='2026-12-21.2';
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
 for(const lang of ['zh','en']){
  for(const [slug,expectedRows] of Object.entries(expected[lang])){
   await desktop.goto(base+'/training/'+lang+'/'+slug+'/',{waitUntil:'domcontentloaded',timeout:60000});
   try{
    await desktop.waitForFunction(n=>document.querySelectorAll('.article-content .course-data-table').length===n,
     expectedRows.length,{timeout:25000});
   }catch(error){
    console.log('HEAT_ROUTE_DIAGNOSTIC',lang,slug,await desktop.locator('body').innerText());
    throw error;
   }
   if(await desktop.locator('.heat-facilitator').count())await desktop.locator('.heat-facilitator > summary').click();
   const grids=await desktop.locator('.article-content .course-data-table').evaluateAll(tables=>tables.map(table=>({
    headers:table.querySelectorAll('thead tr th').length,
    rows:[...table.querySelectorAll('tbody tr')].map(tr=>tr.children.length),
    meaningfulRows:table.querySelectorAll('tbody tr').length,
    headerText:[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim()),
    cellText:[...table.querySelectorAll('tbody tr')].map(tr=>[...tr.children].map(td=>td.textContent.trim())),
    tableInsideRegion:table.parentElement.classList.contains('course-table'),
    overflow:getComputedStyle(table.parentElement).overflowX
   })));
   assert.deepEqual(grids.map(t=>t.meaningfulRows),expectedRows,lang+'/'+slug+' row totals');
   for(const table of grids){
    assert.ok(table.headers>=2 && table.headers<=3,'Expected 2-3 named columns');
    assert.ok(table.rows.every(n=>n===table.headers),'No shifted/missing columns');
    assert.ok(table.headerText.every(Boolean),'Header labels retained');
    assert.ok(table.cellText.every(row=>row.every(Boolean)),'Source content retained');
    assert.ok(table.tableInsideRegion&&table.overflow==='auto','Accessible horizontal table region');
   }
   const body=await desktop.locator('.article-content').innerText();
   assert.ok(!/\|\s*---\s*\|/.test(body),'Raw Markdown table delimiters must disappear');
   console.log('HEAT_RENDERED_TABLES_OK',lang,slug,grids.map(t=>t.headers+'c/'+t.meaningfulRows+'r').join(','));
  }
 }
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
  await desktop.locator('[data-heat-decision]:visible').first().click();
  assert.ok(await desktop.locator('.heat-choice-feedback:visible').first().isVisible());
  await desktop.locator('.heat-scene-nav [data-heat-stage="1"]').click();
  assert.equal(await desktop.locator('.heat-scene:visible').count(),1);
  await desktop.locator('#heat-guided-reset').click();
 }
 console.log('HEAT_ALL_GUIDED_MODULES_PASS');
 // Exercise the published assessment and search, independently of unrelated site pages.
 await desktop.goto(base+'/training/zh/',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('#heat-search').waitFor();
 assert.equal(await desktop.locator('.heat-module').count(),11);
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
 console.log('HEAT_LIVE_ASSESSMENT_PASS');
 const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 for(const lang of ['zh','en'])for(const slug of ['01','02','05','08','09','11']){
  await phone.goto(base+'/training/'+lang+'/'+slug+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await phone.locator('#heat-guided').waitFor();
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Guided lesson fits mobile '+lang);
  await phone.locator('[data-heat-decision]:visible').first().click();
  assert.ok(await phone.locator('.heat-choice-feedback:visible').first().isVisible());
 }

 for(const lang of ['zh','en']){
  for(const slug of ['02','05']){
   await phone.goto(base+'/training/'+lang+'/'+slug+'/',{waitUntil:'domcontentloaded',timeout:60000});
   await phone.waitForFunction(n=>document.querySelectorAll('.course-data-table').length===n,
    expected[lang][slug].length,{timeout:25000});
   if(await phone.locator('.heat-facilitator').count())await phone.locator('.heat-facilitator > summary').click();
   const measures=await phone.locator('.course-table').evaluateAll(containers=>containers.map(el=>({
    width:el.clientWidth,scrollWidth:el.scrollWidth,overflow:getComputedStyle(el).overflowX,
    tableWidth:el.querySelector('table').getBoundingClientRect().width
   })));
   const hints=await phone.locator('.course-table-hint').evaluateAll(nodes=>nodes.map(el=>({text:el.textContent.trim(),visible:getComputedStyle(el).display!=='none'})));
   assert.equal(hints.length,expected[lang][slug].length);
   assert.ok(hints.every(h=>h.visible&&(lang==='zh'?h.text.includes('左右滑动'):h.text.includes('Swipe'))),'Mobile viewers can discover hidden table columns');
   const bodyOverflow=await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert.ok(measures.every(m=>m.overflow==='auto'&&m.scrollWidth>m.width&&m.tableWidth>m.width),
    'Mobile HEAT tables must scroll inside their own regions');
   assert.ok(bodyOverflow<=2,'No whole-page horizontal overflow '+lang+'/'+slug);
   console.log('HEAT_MOBILE_TABLES_OK',lang,slug,JSON.stringify({measures,bodyOverflow}));
   if(lang==='zh'&&slug==='02'){
    await phone.locator('#site-transition.is-hidden').waitFor({state:'attached',timeout:12000});
    await phone.locator('.course-table').first().scrollIntoViewIfNeeded();
    console.log('HEAT_MOBILE_TABLE_PREVIEW_JPEG_BASE64:'+
      (await phone.screenshot({type:'jpeg',quality:43})).toString('base64'));
   }
  }
 }
 await phone.goto(base+'/training/zh/01/?view=practice',{waitUntil:'domcontentloaded',timeout:60000});
 await phone.locator('.heat-question').first().waitFor();
 assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Mobile questions fit the viewport');
 assert.equal(await phone.locator('.heat-question').count(),15);
 await desktop.goto(base+'/training/zh/02/',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.waitForFunction(()=>document.querySelectorAll('.course-data-table').length===1);
 await desktop.locator('#site-transition.is-hidden').waitFor({state:'attached',timeout:12000});
 await desktop.locator('.heat-facilitator > summary').click();
 await desktop.locator('.course-table').first().scrollIntoViewIfNeeded();
 console.log('HEAT_DESKTOP_TABLE_PREVIEW_JPEG_BASE64:'+
   (await desktop.screenshot({type:'jpeg',quality:43})).toString('base64'));
 console.log('HEAT_TABLE_BROWSER_AUDIT_PASS');
}finally{
 await browser.close();
}
