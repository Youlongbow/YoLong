import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const base='https://yolong.bournelong511.workers.dev';
const cssRevision=createHash('sha256').update(readFileSync('assets/editorial.css')).digest('hex').slice(0,12);
const expectedCSS='/assets/editorial.'+cssRevision+'.css';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const assert=(ok,message)=>{if(!ok)throw Error(message);console.log('PASS:',message)};
const errors=[];
try{
 const desktop=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 desktop.on('pageerror',error=>errors.push('desktop: '+error.message));
 await desktop.goto(base+'/zh/',{waitUntil:'networkidle',timeout:60000});
 for(let attempt=0;attempt<30;attempt++){
  const linked=await desktop.locator('link[rel="stylesheet"][href="'+expectedCSS+'"]').count();
  const current=await desktop.locator('.hero-photo').evaluate(el=>getComputedStyle(el).backgroundImage).catch(()=>'');
  if(linked && current.includes('raven-original-4x-3240.webp'))break;
  await desktop.waitForTimeout(1500);
  await desktop.reload({waitUntil:'networkidle',timeout:60000});
 }
 assert(await desktop.locator('link[rel="stylesheet"][href="'+expectedCSS+'"]').count()===1,'Versioned editorial stylesheet prevents stale hero caching');
 const slot=await desktop.locator('.hero-photo').evaluate(el=>{
   const r=el.getBoundingClientRect();
   return {left:r.left,width:r.width,viewport:innerWidth,backgroundSize:getComputedStyle(el).backgroundSize};
 });
 assert(slot.left>slot.viewport*.25,'Desktop photo is positioned in the right-side art slot');
 assert(slot.backgroundSize==='contain','Desktop photo preserves the full original frame without cropping');
 assert((await desktop.locator('h1').innerText()).includes('安全研究'),'Chinese editorial headline is rendered');
 const wrap=await desktop.locator('.editorial-hero h1').evaluate(el=>getComputedStyle(el).textWrap);
 assert(wrap.includes('balance'),'Headings use balanced line breaks');
 const languageDesktop=desktop.locator('.nav .switch-desktop');
 assert(await languageDesktop.isVisible(),'Desktop language selector is visible in the header');
 const selectorDesktop=await languageDesktop.evaluate(el=>{
  const links=[...el.querySelectorAll('a')];
  const selected=el.querySelector('a.on');
  return {labels:links.map(a=>a.innerText),background:getComputedStyle(selected).backgroundColor,
   height:el.getBoundingClientRect().height,width:el.getBoundingClientRect().width,
   accessible:links.every(a=>a.hasAttribute('aria-label'))};
 });
 assert(selectorDesktop.labels.join('|')==='中文|EN' && selectorDesktop.height>=39 && selectorDesktop.accessible,
   'Desktop language selector has readable two-way controls and accessible labels');
 assert(selectorDesktop.background!=='rgba(0, 0, 0, 0)',
   'Selected language has a prominent filled state');
 assert(await desktop.locator('.editorial-hero').isVisible(),'Editorial homepage hero is visible');
 assert(await desktop.locator('.gateway').count()===3,'Three contrasting editorial section cards render');
 const gatewayPictures=await desktop.locator('.gateway-media img').evaluateAll(imgs=>imgs.map(img=>{
  const r=img.parentElement.getBoundingClientRect();
  return {loaded:img.complete&&img.naturalWidth>0,aspect:r.width/r.height};
 }));
 assert(gatewayPictures.length===3&&gatewayPictures.every(x=>x.loaded),'All three editorial gateways show real archived media');
 assert(gatewayPictures.every(x=>Math.abs(x.aspect-16/9)<.06),'All section images keep a consistent 16:9 cover ratio');
 assert(await desktop.locator('.gateway-action').count()===3,'Each editorial gateway has a clear action');
 const monitorCover=await desktop.locator('.gateway-monitor img').getAttribute('src');
 assert(monitorCover==='/assets/media/brand/raven-global-monitor.webp','Global monitoring section has no borrowed third-party risk map branding');
 const originalCover=await desktop.request.get(base+monitorCover);
 assert(originalCover.ok() && (originalCover.headers()['content-type']||'').includes('image/webp'),'Original RAVEN monitoring artwork is served as a self-hosted WebP');


 assert(await desktop.locator('.expertise-item[href^="/capabilities/zh/"]').count()===5,'Five homepage expertise cards are real links');
 assert(await desktop.locator('.expertise-item p').count()===5,'Each expertise card has a meaningful summary');
 const transitionLayout=await desktop.evaluate(()=>{
  const overlay=document.querySelector('#site-transition');
  overlay.classList.remove('is-hidden','is-exiting');
  overlay.classList.add('is-entering');
  const mark=document.querySelector('.transition-mark');
  const word=document.querySelector('.transition-wordmark');
  const rule=document.querySelector('.transition-rule');
  const slogan=document.querySelector('.transition-slogan');
  const a=mark.getBoundingClientRect(),b=word.getBoundingClientRect(),c=rule.getBoundingClientRect(),d=slogan.getBoundingClientRect();
  const loaded=mark.complete&&mark.naturalWidth>0;
  overlay.classList.remove('is-entering');
  overlay.classList.add('is-hidden');
  return {loaded,logoRight:a.right,wordLeft:b.left,wordRight:b.right,lineLeft:c.left,wordTop:b.top,lineTop:c.top,logoHeight:a.height,logoWidth:a.width,wordFont:parseFloat(getComputedStyle(word).fontSize),slogan:slogan.textContent.trim(),sloganTop:d.top,sloganRight:d.right,ruleBottom:c.bottom,viewport:innerWidth};
 });
 assert(transitionLayout.loaded,'Actual official RAVEN mark loads in transition');
 assert(transitionLayout.logoRight<transitionLayout.wordLeft-5,'Transition logo is LEFT of RAVEN wordmark');
 assert(transitionLayout.lineLeft>=transitionLayout.wordLeft-1&&transitionLayout.lineTop>transitionLayout.wordTop,'Red line is BELOW the wordmark');
 assert(transitionLayout.logoWidth>=230&&transitionLayout.wordFont>=185,'Original RAVEN mark and wordmark have tripled in size');
 assert(transitionLayout.wordRight<transitionLayout.viewport-10,'Triple-size desktop brand remains within viewport');
 assert(transitionLayout.slogan==='PREPARED FOR THE UNPREDICTABLE' &&
  transitionLayout.sloganTop>transitionLayout.ruleBottom &&
  transitionLayout.sloganRight<transitionLayout.viewport-8,
  'Approved English slogan appears beneath RAVEN without clipping');
 const visualAsset=await desktop.request.get(base+'/assets/media/brand/raven-original-4x-3240.webp');
 assert(visualAsset.ok(),'New original high-resolution raven artwork is served locally');
 assert((visualAsset.headers()['content-type']||'').includes('image/webp'),'Hero is a standalone WebP image');
 const heroImageSize=await desktop.evaluate(async()=>{
  const img=new Image();
  img.src='/assets/media/brand/raven-original-4x-3240.webp';
  await img.decode();
  return {width:img.naturalWidth,height:img.naturalHeight};
 });
 assert(heroImageSize.width===3240&&heroImageSize.height===1412,'Hero contains original-composition 3240×1412 image detail');
 const background=await desktop.locator('.hero-photo').evaluate(el=>getComputedStyle(el).backgroundImage);
 assert(background.includes('raven-original-4x-3240.webp'),'Hero background uses actual high-resolution image, not old thumbnail');
 const stylesheet=await desktop.request.get(base+'/assets/editorial.css');
 assert(stylesheet.ok(),'Editorial CSS design system is deployed');
 assert(await desktop.locator('.paper').count()>=4,'Migrated research cards render');
 assert(await desktop.locator('#journal .paper-media img').count()>=4,'Research cards show linked research cover images');
 assert(await desktop.locator('#journal .paper-read').count()>=4,'Research cards include explicit read links');

 console.log('RAVEN_DESKTOP_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:56})).toString('base64'));
 await desktop.locator('.editorial-gateways').scrollIntoViewIfNeeded();
 console.log('RAVEN_CARDS_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:52})).toString('base64'));
 await desktop.locator('.switch-desktop a[href="/en/"]').click();
 await desktop.waitForURL('**/en/',{timeout:15000});
 // Initial static SEO markup is intentionally replaced by the hydrated app.
 await desktop.locator('.editorial-hero h1').waitFor({state:'visible',timeout:30000});
 assert((await desktop.locator('.editorial-hero h1').innerText()).includes('Security Research'),'English homepage language switch works');
 await desktop.goto(base+'/capabilities/zh/security-architecture/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('h1').innerText()).includes('高风险环境'),'Chinese capability detail loads');
 assert(await desktop.locator('.capability-step').count()===4,'Capability detail includes four concrete methods');
 assert(await desktop.locator('.capability-bottom li').count()>=6,'Deliverables and operating contexts are populated');
 await desktop.goto(base+'/capabilities/en/security-governance/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('h1').innerText()).includes('Corporate Security Governance'),'English governance capability detail loads');
 await desktop.goto(base+'/capabilities/zh/',{waitUntil:'networkidle',timeout:60000});
 assert(await desktop.locator('.capability-directory-card').count()===5,'All capability entries appear on the bilingual index');
 await desktop.goto(base+'/security/en/',{waitUntil:'networkidle',timeout:60000});
 const liveArchiveCount=Number((await desktop.locator('#match-count').innerText()).match(/\d+/)?.[0]||0);
 assert(liveArchiveCount>=125,'Original event archive retained and new records supported');
 assert(await desktop.locator('.event').count()===18,'Archive uses 18-item initial pagination');
 await desktop.locator('#search').fill('Gas Husky');
 const searchCount=await desktop.locator('.event').count();
 assert(searchCount>=1&&searchCount<18,'Event keyword filter narrows results');
 await desktop.locator('#search').fill('');
 await desktop.locator('#type').selectOption('maritime');
 const maritime=await desktop.locator('.event').count();
 assert(maritime>=1&&maritime<=18,'Maritime category filter returns records');
 await desktop.goto(base+'/security/zh/2026-11-17-001/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('.article-content').innerText()).length>200,'Full Chinese event analysis renders');
 assert((await desktop.locator('.article-content a[href^="https://"]').count())>=1,'Incident sources remain clickable');

 await desktop.goto(base+'/journal/zh/',{waitUntil:'networkidle',timeout:60000});
 assert(await desktop.locator('#journal .paper-media img').count()>=5,'Full research directory has thematic cover artwork');
 const researchMeasure=await desktop.locator('#journal .paper-media').first().evaluate(el=>{
  const r=el.getBoundingClientRect();return r.width/r.height;
 });
 assert(Math.abs(researchMeasure-16/9)<.08,'Research cover images consistently use 16:9 frames');
 assert(await desktop.locator('#journal .paper:not(.pdf-paper)').count()===11,'All eleven Chinese research entries appear as native article cards');
 assert(await desktop.locator('#journal a.paper-title-link[href^="/journal/zh/"]').count()===11,'Every research card opens a native RAVEN article');
 assert(await desktop.locator('#journal a[href*="notion.com"]').count()===0,'No research card points to Notion');
 console.log('RAVEN_RESEARCH_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:48})).toString('base64'));
 await desktop.goto(base+'/journal/zh/bla-strategy-analysis/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('.article-content').innerText()).length>6000,'Long research report migrated in full');
 assert(await desktop.locator('.article-figure img').count()>=10,'All ten BLA vector figures render as local image elements');
 const firstFigure=desktop.locator('.article-figure img').first();
 assert(await firstFigure.evaluate(img=>img.complete&&img.naturalWidth>0),'BLA original vector figure loads from Cloudflare local media');
 const figureLayout=await desktop.locator('.article-diagram img').first().evaluate(img=>{
  const r=img.getBoundingClientRect();return {width:r.width,height:r.height,native:img.naturalWidth/img.naturalHeight};
 });
 assert(Math.abs(figureLayout.width/figureLayout.height-figureLayout.native)<.08,'Original research diagrams retain intrinsic aspect ratio');


 await desktop.goto(base+'/journal/zh/pakistan-drc-mining-comparison/',{waitUntil:'networkidle',timeout:60000});
 assert(await desktop.locator('.article-table table').count()>=1,'Migrated research tables render as genuine HTML tables');
 assert(!(await desktop.locator('.article-content').innerText()).includes('<colgroup>'),'Notion column metadata is no longer visible');
 await desktop.goto(base+'/journal/zh/in-amenas-cascading-security-failure/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('.article-content').innerText()).length>6000,'In Amenas original study migrated into a full native page');
 assert(await desktop.locator('a[href$="e78ff1c5-8d9a-4280-aaa8-d7e053f86f64.pdf"]').count()>=1,'In Amenas original PDF opens locally');
 await desktop.goto(base+'/journal/en/bla-war-logic/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('.article-content').innerText()).length>5000,'Complete English translation of the BLA warfare study renders');
 await desktop.goto(base+'/journal/en/pakistan-drc-mining-comparison/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('.article-content').innerText()).length>6000,'English research report renders');
 await desktop.goto(base+'/about/zh/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('.profile-design.profile-about').innerText()).length>850,'Chinese About uses the dedicated editorial profile layout');
 assert(await desktop.locator('.profile-story').count()===3,'About page presents three editorial career chapters');
 assert(await desktop.locator('.profile-photo img').count()===4,'About photo assets render in hero plus all three chapter slots');
 assert(await desktop.locator('.profile-photo img').first().evaluate(img=>img.complete&&img.naturalWidth>0),'Local About-page hero photograph is loaded');
 const heroPresentation=await desktop.locator('.profile-about .profile-hero-visual').evaluate(el=>({
  fit:getComputedStyle(el.querySelector('img')).objectFit,
  backdrop:getComputedStyle(el,'::before').backgroundImage
 }));
 assert(heroPresentation.fit==='contain'&&heroPresentation.backdrop.includes('about-hero-orange-vest-original-2026.webp'),'About hero shows the full original two-worker photograph without edge crop');
 assert(await desktop.locator('.profile-story').first().locator('img[src$="/723223d1-ceb8-46d1-92c3-729d03b290b4.webp"]').count()===1,'First career panel uses the former hero training photograph');
 assert(await desktop.locator('.profile-story').nth(1).locator('img[src$="/about-desert-hilux-original-2026.webp"]').count()===1,'Second career panel uses original field vehicle photo');
 assert(await desktop.locator('.profile-story').nth(2).locator('img[src$="/about-perimeter-aerial-2026.webp"]').count()===1,'Fourth About photo uses the supplied 16:9 aerial perimeter photograph');
 assert(await desktop.locator('.profile-book-cover-photo[src$="/book-editions-official.avif"]').count()===1,'Published-work section shows both supplied official book covers');
 const editorialImgs=await desktop.locator('.profile-story img').evaluateAll(imgs=>imgs.map(x=>({src:x.currentSrc,width:x.naturalWidth,height:x.naturalHeight,fit:getComputedStyle(x).objectFit,loaded:x.complete&&x.naturalWidth>0&&x.naturalHeight>0})));
 console.log('ABOUT_IMAGE_DIMENSIONS:'+JSON.stringify(editorialImgs));
 assert(editorialImgs.length===3&&editorialImgs.every(x=>x.loaded&&x.width>=500&&x.height>=430)&&editorialImgs[0].fit==='contain'&&editorialImgs[1].fit==='cover'&&editorialImgs[2].fit==='contain',
  'Original photos decode at full proportions including the perimeter panorama');

 const aboutColumns=await desktop.locator('.profile-hero').evaluate(el=>{
  const copy=el.querySelector('.profile-hero-copy').getBoundingClientRect();
  const image=el.querySelector('.profile-hero-visual').getBoundingClientRect();
  return {copyRight:copy.right,imageLeft:image.left,copyWidth:copy.width,imageWidth:image.width};
 });
 assert(aboutColumns.copyRight<aboutColumns.imageLeft && aboutColumns.copyWidth>350 && aboutColumns.imageWidth>350,'Desktop About uses genuinely separate readable copy and image columns');
 const aboutHeroFit=await desktop.locator('.profile-about .profile-hero-photo img').evaluate(el=>{
   const rect=el.getBoundingClientRect();
   const naturalRatio=el.naturalWidth/el.naturalHeight;
   const imageWidth=Math.min(rect.width,rect.height*naturalRatio);
   return {fit:getComputedStyle(el).objectFit,naturalWidth:el.naturalWidth,naturalHeight:el.naturalHeight,
     frameWidth:rect.width,displayedWidth:imageWidth};
 });
 console.log('ABOUT_HERO_FULL_FRAME:'+JSON.stringify(aboutHeroFit));
 assert(aboutHeroFit.fit==='contain' && aboutHeroFit.naturalWidth>900 &&
   aboutHeroFit.displayedWidth/aboutHeroFit.frameWidth>.87,
   'About hero keeps both subjects visible at substantial display width');
 console.log('RAVEN_ABOUT_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:46})).toString('base64'));
 await desktop.locator('.profile-story').first().scrollIntoViewIfNeeded();
 await desktop.locator('.profile-story').first().locator('img').evaluate(img=>img.decode());
 console.log('RAVEN_ABOUT_FIRST_PHOTO_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:48})).toString('base64'));
 await desktop.locator('.profile-story').nth(1).scrollIntoViewIfNeeded();
 const aboutChapterImage=desktop.locator('.profile-story').nth(1).locator('img');
 await aboutChapterImage.evaluate(img=>img.decode());
 assert(await aboutChapterImage.evaluate(img=>img.naturalWidth>0),'Second About chapter image decodes correctly');
 console.log('RAVEN_ABOUT_STORY_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:46})).toString('base64'));
 const mobileAbout=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await mobileAbout.goto(base+'/about/zh/',{waitUntil:'networkidle',timeout:60000});
 const aboutHeroMobile=await mobileAbout.locator('.profile-about .profile-hero-photo img').evaluate(img=>({
   currentSrc:img.currentSrc,loaded:img.complete&&img.naturalWidth>0,
   objectFit:getComputedStyle(img).objectFit,viewport:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth
 }));
 console.log('ABOUT_MOBILE_HERO:'+JSON.stringify(aboutHeroMobile));
 assert(aboutHeroMobile.currentSrc.endsWith('/about-hero-orange-vest-original-2026.webp')&&aboutHeroMobile.loaded&&aboutHeroMobile.objectFit==='contain'&&aboutHeroMobile.overflow<=2,
  'Mobile About hero retains both workers without crop or horizontal overflow');
 console.log('RAVEN_ABOUT_MOBILE_JPEG_BASE64:'+(await mobileAbout.screenshot({type:'jpeg',quality:48})).toString('base64'));
 await mobileAbout.locator('.profile-story').first().scrollIntoViewIfNeeded();
 await mobileAbout.locator('.profile-story').first().locator('img').evaluate(img=>img.decode());
 console.log('RAVEN_ABOUT_MOBILE_FIRST_JPEG_BASE64:'+(await mobileAbout.screenshot({type:'jpeg',quality:48})).toString('base64'));
 await mobileAbout.close();
 await desktop.locator('.profile-book').scrollIntoViewIfNeeded();
 assert(await desktop.locator('.profile-book-cover-photo').evaluate(img=>img.complete&&img.naturalWidth>=1000),'Supplied Chinese and English book cover composite stays sharp');
 console.log('RAVEN_BOOK_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:54})).toString('base64'));
 await desktop.goto(base+'/experience/en/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('.profile-design.profile-experience').innerText()).length>1800,'English experience page renders redesigned copy and projects');
 assert(await desktop.locator('.profile-story').count()===4,'Experience page presents four project categories');
 assert(await desktop.locator('.profile-assignment').count()===4,'Selected project roles are presented as four legible cards');
 assert(await desktop.locator('.profile-archive').count()===3,'Additional project archive remains accessible');
 assert(await desktop.locator('.profile-photo img').count()===5,'Experience photography includes hero plus all four project categories');
 console.log('RAVEN_EXPERIENCE_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:46})).toString('base64'));
 await desktop.locator('.profile-story').nth(1).scrollIntoViewIfNeeded();
 const experienceChapterImage=desktop.locator('.profile-story').nth(1).locator('img');
 await experienceChapterImage.evaluate(img=>img.decode());
 assert(await experienceChapterImage.evaluate(img=>img.naturalWidth>0),'Second Experience chapter image decodes correctly');
 console.log('RAVEN_EXPERIENCE_STORY_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:46})).toString('base64'));

 const desktopExperienceGallery=await desktop.locator('.profile-experience .profile-story').evaluateAll(rows=>rows.map(row=>{
  const c=row.querySelector('.profile-story-copy').getBoundingClientRect();
  const v=row.querySelector('.profile-story-visual').getBoundingClientRect();
  const img=row.querySelector('img');
  return {copyLeft:c.left,copyRight:c.right,copyBottom:c.bottom,
    imageLeft:v.left,imageRight:v.right,imageTop:v.top,imageBottom:v.bottom,
    aspect:v.width/v.height,loaded:img.complete&&img.naturalWidth>0};
 }));
 assert(desktopExperienceGallery.length===4&&desktopExperienceGallery.every(x=>x.loaded),
  'All four Experience photographs decode in desktop gallery');
 assert(desktopExperienceGallery.every(x=>Math.abs(x.aspect-1.6)<.14),
  'Desktop Experience photograph frames have consistent 8:5 proportions');
 assert(desktopExperienceGallery.every(x=>x.imageRight<=x.copyLeft+3||x.copyRight<=x.imageLeft+3),
  'Desktop Experience copy and photography occupy separate columns');
 await desktop.locator('.profile-experience .profile-story').first().scrollIntoViewIfNeeded();
 console.log('RAVEN_EXPERIENCE_FIRST_PANEL_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:52})).toString('base64'));

 await desktop.goto(base+'/experience/zh/?r='+cssRevision,{waitUntil:'networkidle',timeout:60000});
 for(let attempt=0;attempt<12;attempt++){
  if(await desktop.locator('link[rel="stylesheet"][href="'+expectedCSS+'"]').count())break;
  await desktop.waitForTimeout(900);
  await desktop.reload({waitUntil:'networkidle',timeout:60000});
 }
 const experienceStyleInfo=await desktop.evaluate(()=>({
  lang:document.documentElement.lang,
  stylesheet:[...document.querySelectorAll('link[rel="stylesheet"]')].map(x=>x.getAttribute('href'))
 }));
 console.log('RAVEN_EXPERIENCE_STYLESHEET:'+JSON.stringify(experienceStyleInfo));
 assert(await desktop.locator('link[rel="stylesheet"][href="'+expectedCSS+'"]').count()===1,
  'Experience Chinese page serves current versioned CSS rather than a cached layout');
 const visitorCopy=await desktop.locator('.profile-experience .profile-section-head>p').allInnerTexts();
 assert(visitorCopy.length===2&&visitorCopy.every(t=>
  !/避免重复|按照真实业务场景展示|重点展示承担的职责|项目按照业务领域归档/.test(t)),
  'Experience section introductions are written for visitors, not as editorial instructions');
 const closing1440=await desktop.locator('.profile-experience .profile-closing h2').evaluate(el=>{
  const s=getComputedStyle(el);const r=el.getBoundingClientRect();
  return {text:el.textContent.trim(),height:r.height,lineHeight:parseFloat(s.lineHeight),
   clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,wrap:s.whiteSpace};
 });
 console.log('RAVEN_EXPERIENCE_CLOSING_1440:'+JSON.stringify(closing1440));
 assert(closing1440.text==='安全工作的价值，最终由现场执行、人员保护与业务连续性体现。'
  &&closing1440.wrap==='nowrap'&&closing1440.height<=closing1440.lineHeight+2
  &&closing1440.scrollWidth<=closing1440.clientWidth+2,
  'Chinese Experience closing is a single unclipped line at 1440px desktop');
 await desktop.setViewportSize({width:1024,height:820});
 await desktop.goto(base+'/experience/zh/',{waitUntil:'networkidle',timeout:60000});
 const tabletExperience=await desktop.locator('.profile-experience .profile-story').evaluateAll(rows=>rows.map(row=>{
  const text=row.querySelector('.profile-story-copy').getBoundingClientRect();
  const img=row.querySelector('.profile-story-visual').getBoundingClientRect();
  return {top:img.top,copyBottom:text.bottom,aspect:img.width/img.height,
   width:img.width,overflow:document.documentElement.scrollWidth-innerWidth};
 }));
 assert(tabletExperience.length===4&&tabletExperience.every(x=>
  x.top>=x.copyBottom-2 && Math.abs(x.aspect-1.6)<.1 && x.overflow<=2),
  '1024px tablet Experience displays text above consistently proportioned images');

 const closing1024=await desktop.locator('.profile-experience .profile-closing h2').evaluate(el=>{
  const r=el.getBoundingClientRect();return {height:r.height,lineHeight:parseFloat(getComputedStyle(el).lineHeight),
   overflow:el.scrollWidth-el.clientWidth,nowrap:getComputedStyle(el).whiteSpace==='nowrap'};
 });
 console.log('RAVEN_EXPERIENCE_CLOSING_1024:'+JSON.stringify(closing1024));
 assert(closing1024.nowrap&&closing1024.height<=closing1024.lineHeight+2&&closing1024.overflow<=2,
  'Chinese Experience closing remains one line without overflow at 1024px');

 await desktop.setViewportSize({width:1440,height:900});

 await desktop.goto(base+'/contact/zh/',{waitUntil:'networkidle',timeout:60000});
 assert((await desktop.locator('.article-content').innerText()).length>200,'Contact page migrated');
 await desktop.goto(base+'/training/zh/',{waitUntil:'networkidle',timeout:60000});
 assert(await desktop.locator('.heat-module').count()===11,'HEAT displays ten skill modules and integrated exercises');
 assert(await desktop.locator('.heat-paths article').count()===3,'Independent, group and instructor practice paths are available');
 await desktop.locator('#heat-search').fill('失联');
 const matches=await desktop.locator('.heat-module:visible').count();
 assert(matches>0&&matches<11,'Skill search narrows the curriculum');
 await desktop.locator('#heat-search').fill('');
 assert(await desktop.locator('.heat-module:visible').count()===11,'Clearing search restores the curriculum');
 console.log('RAVEN_TRAINING_JPEG_BASE64:'+(await desktop.screenshot({type:'jpeg',quality:48})).toString('base64'));
 await desktop.goto(base+'/training/en/01/',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('.heat-lesson').first().waitFor();
 assert(await desktop.locator('.heat-lesson').count()===8,'English module offers eight taught skills');
 assert((await desktop.locator('.heat-lesson-body').allTextContents()).join('').length>4500,'English HEAT skills retain complete teaching text');
 await desktop.locator('.heat-lesson summary').nth(1).click();
 assert(await desktop.locator('.heat-lesson[open]').count()===2,'Learners can expand a skill independently');
 assert(await desktop.locator('.heat-action-card textarea').count()>0,'Learners can complete an action card');
 await desktop.goto(base+'/training/zh/11/',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('.heat-learning').waitFor();
 assert(await desktop.locator('.heat-facilitator,#heat-observer,.course-data-table').count()===0,'Self-paced integrated case has no facilitator observation form');
 await desktop.goto(base+'/training/zh/01/?view=practice',{waitUntil:'domcontentloaded',timeout:60000});
 await desktop.locator('.heat-question').first().waitFor();
 assert(await desktop.locator('.heat-question').count()===15,'Module practice is integrated into the site');
 await desktop.locator('#heat-submit').click();
 assert((await desktop.locator('#heat-quiz-error').innerText()).length>0,'Incomplete attempts request the remaining answers');
 const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 mobile.on('pageerror',error=>errors.push('mobile: '+error.message));
 await mobile.goto(base+'/zh/',{waitUntil:'networkidle',timeout:60000});
 const languageMobile=mobile.locator('.header-tools .switch-mobile');
 assert(await languageMobile.isVisible(),'Mobile language switch is always visible without opening the menu');
 const headerFit=await mobile.evaluate(()=>{
  const brand=document.querySelector('.top .logo').getBoundingClientRect();
  const selector=document.querySelector('.switch-mobile').getBoundingClientRect();
  const menu=document.querySelector('#menu').getBoundingClientRect();
  return {brandRight:brand.right,selectorLeft:selector.left,selectorRight:selector.right,
   menuLeft:menu.left,menuRight:menu.right,viewport:innerWidth,scroll:document.documentElement.scrollWidth};
 });
 assert(headerFit.brandRight+2<=headerFit.selectorLeft && headerFit.selectorRight+2<=headerFit.menuLeft
  && headerFit.menuRight<headerFit.viewport && headerFit.scroll<=headerFit.viewport+1,
  'Mobile header fits the logo, bilingual switch and menu without overlap or horizontal scrolling');
 await mobile.locator('.switch-mobile a[href="/en/"]').click();
 await mobile.waitForURL('**/en/',{timeout:15000});
 await mobile.locator('.editorial-hero h1').waitFor({state:'visible',timeout:15000});
 assert(await mobile.locator('.switch-mobile a[aria-current="page"]').innerText()==='EN',
   'Mobile English switch updates current language state');
 await mobile.locator('.switch-mobile a[href="/zh/"]').click();
 await mobile.waitForURL('**/zh/',{timeout:15000});
 await mobile.locator('.editorial-hero h1').waitFor({state:'visible',timeout:15000});
 assert(await mobile.locator('.switch-mobile a[aria-current="page"]').innerText()==='中文',
   'Mobile Chinese switch restores language correctly');
 console.log('RAVEN_MOBILE_JPEG_BASE64:'+(await mobile.screenshot({type:'jpeg',quality:58})).toString('base64'));

 for(const img of await mobile.locator('.gateway-media img').all()){
   await img.scrollIntoViewIfNeeded();
   await img.evaluate(el=>el.decode().catch(()=>{}));
 }
 const phoneGateways=await mobile.locator('.editorial-gateways').evaluate(container=>{
   const c=container.getBoundingClientRect();
   const cards=[...container.querySelectorAll('.gateway')].map(el=>{
     const b=el.getBoundingClientRect();
     const t=el.querySelector('h2').getBoundingClientRect();
     const img=el.querySelector('img');
     return {left:b.left,right:b.right,width:b.width,height:b.height,titleHeight:t.height,
       imgLoaded:img.complete&&img.naturalWidth>0,imgSrc:img.getAttribute('src')};
   });
   return {width:c.width,columns:getComputedStyle(container).gridTemplateColumns.split(' ').length,cards};
 });
 assert(phoneGateways.columns===1,'Mobile homepage renders ONE full-width editorial gateway column');
 assert(phoneGateways.cards.length===3&&phoneGateways.cards.every(x=>x.width>=310),'Mobile gateway cards use readable widths, not three narrow columns');
 assert(phoneGateways.cards.every(x=>x.imgLoaded&&x.titleHeight<85),'Mobile gateway images load and headings avoid vertical word stacking');
 assert(phoneGateways.cards[1].imgSrc==='/assets/media/brand/raven-global-monitor.webp','Security intelligence uses original unbranded RAVEN artwork');
 await mobile.locator('.editorial-gateways').scrollIntoViewIfNeeded();
 console.log('RAVEN_MOBILE_CARDS_JPEG_BASE64:'+(await mobile.screenshot({type:'jpeg',quality:62})).toString('base64'));
 await mobile.locator('.gateway-monitor').click();
 await mobile.waitForURL('**/security/zh/',{timeout:15000});
 assert((await mobile.locator('#monitor h2').first().innerText()).includes('全球安全'),'Mobile monitoring card opens the actual intelligence archive');
 await mobile.goto(base+'/zh/',{waitUntil:'networkidle',timeout:60000});
 assert(await mobile.locator('.expertise-item[href^="/capabilities/zh/"]').count()===5,'All five clickable specialties are available on mobile');
 await mobile.goto(base+'/about/zh/',{waitUntil:'networkidle',timeout:60000});
 const aboutMobile=await mobile.locator('.profile-hero').evaluate(el=>{
  const c=el.querySelector('.profile-hero-copy').getBoundingClientRect();
  const im=el.querySelector('.profile-hero-visual').getBoundingClientRect();
  return {copyBottom:c.bottom,imageTop:im.top,docWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 });
 assert(aboutMobile.copyBottom<=aboutMobile.imageTop+2,'Mobile About stacks the hero photograph below the copy');
 assert(aboutMobile.docWidth<=aboutMobile.viewport+2,'Mobile About has no horizontal overflow');

 const mobileMetrics=await mobile.locator('.profile-about .profile-stat').evaluateAll(items=>items.map(el=>{
  const title=el.querySelector('strong'),label=el.querySelector('span');
  const a=title.getBoundingClientRect(),b=label.getBoundingClientRect();
  return {title:title.textContent.trim(),titleBottom:a.bottom,labelTop:b.top,
   titleRight:a.right,labelRight:b.right,viewport:innerWidth,
   direction:getComputedStyle(el).flexDirection};
 }));
 assert(mobileMetrics.length===3&&mobileMetrics.some(x=>x.title==='GOVERNANCE'),
  'About page retains all three metrics including GOVERNANCE');
 assert(mobileMetrics.every(x=>x.direction==='column' && x.titleBottom+1<x.labelTop
  && x.titleRight<=x.viewport+1 && x.labelRight<=x.viewport+1),
  'Mobile About metric titles stack above descriptions with no overlap');

 await mobile.goto(base+'/experience/zh/',{waitUntil:'networkidle',timeout:60000});
 const experienceMobile=await mobile.evaluate(()=>({docWidth:document.documentElement.scrollWidth,viewport:innerWidth}));
 assert(experienceMobile.docWidth<=experienceMobile.viewport+2,'Mobile Experience has no horizontal overflow');

 const mobileExperienceGallery=await mobile.locator('.profile-experience .profile-story').evaluateAll(rows=>rows.map(row=>{
  const c=row.querySelector('.profile-story-copy').getBoundingClientRect();
  const v=row.querySelector('.profile-story-visual').getBoundingClientRect();
  const img=row.querySelector('img');
  return {copyBottom:c.bottom,imageTop:v.top,aspect:v.width/v.height,
   loaded:img.complete&&img.naturalWidth>0,viewport:innerWidth,imageRight:v.right};
 }));
 assert(mobileExperienceGallery.length===4&&mobileExperienceGallery.every(x=>
   x.loaded&&x.imageTop>=x.copyBottom-2&&Math.abs(x.aspect-1.5)<.12&&x.imageRight<=x.viewport+1),
   '390px mobile Experience stacks four 3:2 photographs below readable copy');

 const closingMobile=await mobile.locator('.profile-experience .profile-closing h2').evaluate(el=>({
   wraps:getComputedStyle(el).whiteSpace!=='nowrap',
   overflow:el.scrollWidth-el.clientWidth,
   visible:el.getBoundingClientRect().width<=innerWidth
 }));
 assert(closingMobile.wraps&&closingMobile.overflow<=2&&closingMobile.visible,
  '390px mobile Experience closing wraps naturally without horizontal clipping');

 const experienceSecondPhoto=mobile.locator('.profile-experience .profile-story').nth(1).locator('img');
 await experienceSecondPhoto.scrollIntoViewIfNeeded();
 await experienceSecondPhoto.evaluate(img=>img.decode());
 await mobile.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const mobilePhotoPaint=await experienceSecondPhoto.evaluate(img=>{
   const r=img.getBoundingClientRect(),v=getComputedStyle(img);
   return {src:img.currentSrc,loaded:img.complete&&img.naturalWidth>0,
    width:r.width,height:r.height,display:v.display,visibility:v.visibility,
    opacity:v.opacity,aspect:r.width/r.height};
 });
 assert(mobilePhotoPaint.loaded&&mobilePhotoPaint.width>250
   &&mobilePhotoPaint.height>160&&mobilePhotoPaint.visibility==='visible'
   &&mobilePhotoPaint.opacity==='1',
   'Mobile second Experience photograph is decoded and fully visible in its frame');
 console.log('RAVEN_EXPERIENCE_MOBILE_PHOTO_LAYOUT:'+JSON.stringify(mobilePhotoPaint));
 console.log('RAVEN_EXPERIENCE_MOBILE_SECOND_PANEL_JPEG_BASE64:'+(await mobile.screenshot({type:'jpeg',quality:58})).toString('base64'));

 assert(await mobile.locator('.profile-assignment').count()===4,'Mobile Experience retains all selected projects');
 await mobile.goto(base+'/zh/',{waitUntil:'networkidle',timeout:60000});
 const mobileLockup=await mobile.evaluate(()=>{
  const overlay=document.querySelector('#site-transition');
  overlay.classList.remove('is-hidden','is-exiting');
  overlay.classList.add('is-entering');
  const mark=document.querySelector('.transition-mark').getBoundingClientRect();
  const word=document.querySelector('.transition-wordmark').getBoundingClientRect();
  const slogan=document.querySelector('.transition-slogan'), sr=slogan.getBoundingClientRect();
  const result={logoRight:mark.right,wordLeft:word.left,wordRight:word.right,viewport:innerWidth,logoWidth:mark.width,wordFont:parseFloat(getComputedStyle(document.querySelector('.transition-wordmark')).fontSize),slogan:slogan.textContent.trim(),sloganLeft:sr.left,sloganRight:sr.right,sloganTop:sr.top,wordBottom:word.bottom};
  overlay.classList.remove('is-entering');
  overlay.classList.add('is-hidden');
  return result;
 });
 assert(mobileLockup.logoRight<mobileLockup.wordLeft && mobileLockup.wordRight<=mobileLockup.viewport,'Mobile transition remains horizontal without overflow');
 assert(mobileLockup.logoWidth>=80&&mobileLockup.wordFont>=50,'Mobile loading identity is visibly enlarged');
 assert(mobileLockup.slogan==='PREPARED FOR THE UNPREDICTABLE' &&
  mobileLockup.sloganLeft>=0 && mobileLockup.sloganRight<=mobileLockup.viewport &&
  mobileLockup.sloganTop>mobileLockup.wordBottom,
  'Mobile loader shows approved slogan as one readable line below the original identity');
 assert(await mobile.locator('#menu').isVisible(),'Mobile navigation control is visible');
 await mobile.locator('#menu').click();
 assert(await mobile.locator('#nav').isVisible(),'Mobile navigation opens');
 const width=await mobile.evaluate(()=>{
  const inner=window.innerWidth,scroll=document.documentElement.scrollWidth;
  const offenders=[...document.querySelectorAll('body *')].map(el=>{
   const r=el.getBoundingClientRect();
   return {tag:el.tagName,cls:String(el.className||'').slice(0,90),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)};
  }).filter(o=>o.right>inner+2||o.left < -5).filter(o=>o.width<3000).slice(0,14);
  return {scroll,inner,offenders};
 });
 console.log('RAVEN_MOBILE_OVERFLOW_DIAGNOSTIC:'+JSON.stringify(width));
 assert(width.scroll<=width.inner+1,'No horizontal overflow on mobile');
 await mobile.setViewportSize({width:320,height:800});
 await mobile.goto(base+'/zh/',{waitUntil:'networkidle',timeout:60000});
 const narrow=await mobile.evaluate(()=>{
  const brand=document.querySelector('.top .logo').getBoundingClientRect();
  const choice=document.querySelector('.switch-mobile').getBoundingClientRect();
  const menu=document.querySelector('#menu').getBoundingClientRect();
  return {brandRight:brand.right,choiceLeft:choice.left,choiceRight:choice.right,
   menuLeft:menu.left,menuRight:menu.right,viewport:innerWidth,scroll:document.documentElement.scrollWidth};
 });
 assert(narrow.brandRight<=narrow.choiceLeft+1 && narrow.choiceRight<=narrow.menuLeft+1
  && narrow.menuRight<=narrow.viewport && narrow.scroll<=narrow.viewport+1,
  'Small 320px phone keeps language switch visible without overlap');

 await mobile.goto(base+'/about/zh/',{waitUntil:'networkidle',timeout:60000});
 const narrowMetrics=await mobile.locator('.profile-about .profile-stat').evaluateAll(items=>items.map(el=>{
  const t=el.querySelector('strong').getBoundingClientRect();
  const l=el.querySelector('span').getBoundingClientRect();
  return {titleBottom:t.bottom,labelTop:l.top,titleRight:t.right,labelRight:l.right,viewport:innerWidth};
 }));
 assert(narrowMetrics.length===3&&narrowMetrics.every(x=>x.titleBottom<x.labelTop
  && x.titleRight<=x.viewport+1&&x.labelRight<=x.viewport+1),
  '320px About metric titles and Chinese descriptions remain separated');
 await mobile.goto(base+'/experience/zh/',{waitUntil:'networkidle',timeout:60000});
 const narrowGallery=await mobile.locator('.profile-experience .profile-story').evaluateAll(rows=>rows.map(row=>{
  const a=row.querySelector('.profile-story-copy').getBoundingClientRect();
  const b=row.querySelector('.profile-story-visual').getBoundingClientRect();
  return {textBottom:a.bottom,photoTop:b.top,aspect:b.width/b.height,
   photoRight:b.right,viewport:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth};
 }));
 assert(narrowGallery.length===4&&narrowGallery.every(x=>
  x.photoTop>=x.textBottom-2&&Math.abs(x.aspect-1.5)<.12
  &&x.photoRight<=x.viewport+1&&x.overflow<=2),
  '320px mobile Experience keeps four photos uncropped by layout and text unobstructed');



 assert(errors.length===0,'No unhandled JavaScript errors: '+errors.join('; '));
 console.log('BROWSER PREVIEW TEST SUCCESS');
}finally{await browser.close()}
