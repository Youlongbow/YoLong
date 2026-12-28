import {validAnswer,rightAnswer,answerText,answerControls,readAnswer,renderLab,initLab,renderLearningPlan,renderOperations} from './heat/learning-lab.mjs?v=20261228-1';
import {certificateForm,initCertificate,restoreCertificate} from './heat/certificate.mjs?v=20261223-1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function shuffle(items,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function selectQuestions(data,mode,slug,random=Math.random,previous=[]){
 const pool=data.questions.filter(q=>q.mode===mode&&(mode==='exam'||q.module===slug));
 if(mode!=='exam')return shuffle(pool,random);
 const selected=[];
 for(let n=1;n<=10;n++){
  const group=pool.filter(q=>q.module===String(n).padStart(2,'0'));
  if(group.length<5)throw Error('Incomplete assessment blueprint');
  const unseen=group.filter(q=>!previous.includes(q.id)),seen=group.filter(q=>previous.includes(q.id));
  selected.push(...[...shuffle(unseen,random),...shuffle(seen,random)].slice(0,5));
 }
 return shuffle(selected,random);
}
export function gradeQuestions(questions,answers,{passPercent=80,moduleMinimumPercent=60}={}){
 const modules={};let correct=0,answered=0;
 for(const q of questions){const valid=validAnswer(q,answers[q.id]);const hit=rightAnswer(q,answers[q.id]);
  answered+=Number(valid);correct+=Number(hit);const m=modules[q.module]??={correct:0,total:0};m.total++;m.correct+=Number(hit);
 }
 const percent=questions.length?Math.round(correct/questions.length*100):0;
 const gaps=Object.entries(modules).filter(([,v])=>v.correct/v.total*100<moduleMinimumPercent).map(([k])=>k);
 return {correct,total:questions.length,answered,percent,modules,gaps,passed:questions.length>0&&answered===questions.length&&correct/questions.length*100>=passPercent&&gaps.length===0};
}
export function restoreAttempt(raw,questions){
 if(!raw||!Array.isArray(raw.order)||raw.order.length!==questions.length||new Set(raw.order).size!==questions.length)return null;
 const byId=new Map(questions.map(q=>[q.id,q]));
 if(raw.order.some(id=>!byId.has(id)))return null;
 const answers={},options={};
 for(const id of raw.order){const q=byId.get(id),o=raw.options?.[id];if(!Array.isArray(o)||o.length!==q.options.length||new Set(o).size!==o.length||o.some(i=>!Number.isInteger(i)||i<0||i>=o.length))return null;options[id]=o;
  const a=raw.answers?.[id];if(validAnswer(q,a)||(q.type==='order'&&Array.isArray(a)&&a.length===q.options.length&&a.every(i=>i===null||(Number.isInteger(i)&&i>=0&&i<q.options.length))))answers[id]=a;
 }
 const certificate=restoreCertificate(raw.certificate);
 return {order:raw.order,options,answers,submitted:raw.submitted===true&&questions.every(q=>validAnswer(q,answers[q.id])),...(certificate?{certificate}:{})};
}
const copy={
 zh:{title:'意识 · 经验 · 技能',lead:'为旅行、留学、差旅、海外生活和现场活动做好准备。学会看见变化，判断选择，采取行动，并帮助身边的人。',units:'技能单元',practice:'模块练习',exam:'综合测评',hours:'建议混合学习',hour:'小时',start:'开始学习',search:'搜索课程或技能，例如：接送、急救、失联',path:"按自己的进度学习",solo:'独自学习',soloText:'从课内订单、消息和示意图开始，跟随示范作出选择，再比较不同做法。',group:"随时暂停与继续",groupText:"按自己的时间学习；情境选择和练习记录保存在当前浏览器，可随时回来继续。",instructor:"按反馈复习",instructorText:"查看每个选择的讲解，返回相关方法，再尝试新的情境。",programme:"自定进度学习与自测",programmeText:"十个主题模块与一个综合案例均可独立学习。你可以顺序学习，也可以选择当前需要的主题；案例、讲解、练习与反馈均在课内提供。",assessmentText:"综合自测共50题：总分达到80%，每个模块至少3/5题正确。根据反馈选择需要复习的内容。",directory:'课程目录',scenario:'从这个场景开始',outcomes:'方法讲解',method:'方法与动作',example:'结合一个例子来看',reason:'判断依据',card:'随身参考',cardHelp:'可按需要留下参考记录，供以后使用。练习时使用虚构信息，记录保存在当前浏览器。',print:'打印本课材料',question:'题',submit:'提交并查看反馈',retake:'重新练习',retryExam:'重新测评',review:'只看需要复习的题',all:'查看全部题',answered:'已作答',missing:'请先完成所有题目。已定位第一道未答题。',correct:'判断正确',incorrect:'需要复习',your:'你的选择',recommended:'参考选择',learn:'回到对应技能',result:'知识测评结果',practiceResult:'练习反馈',passed:'知识测评达标',revise:'按反馈复习后再测',skillNote:"可以随时返回对应方法，查看讲解后重新自测。",saved:'已保存在当前浏览器',notSaved:'浏览器未允许保存；本次仍可学习、答题和打印。',empty:'没有匹配的课程',sources:'延伸阅读与教学依据',sourceNote:'课程情境与练习为RAVEN原创。外部指引用于核对相关主题，课程按当地应急联系方式和个人情况应用。',version:'课程版本',continue:'进入模块',questionsIntro:'按题目给出的条件选择。选定后点击“查看本题讲解”，理解依据后可以重新选择；完成全部题目后查看本轮汇总。',examIntro:'每轮从100道综合题中选50题，每个主题5题，包含单选、多选和排序。完成全部题目后查看反馈；重考优先使用上轮未出现的题目。',back:'返回学习内容',next:'下一模块',previous:'上一模块',module:'模块',correctCount:'正确',weak:'重点复习模块',complete:"已完成本轮自测，可查看反馈或继续学习。",note:'练习记录',overall:'总分',remaining:'待完成',practicalTitle:"综合案例与自测"},
 en:{title:'Awareness. Experience. Skills.',lead:'Prepare for travel, study, business trips, living abroad and field activities. Notice change, judge your options, act and help the people with you.',units:'skill units',practice:'practice questions',exam:'assessment',hours:'suggested blended learning',hour:'hours',start:'Start learning',search:'Search skills: pickup, first aid, lost contact',path:"Learn at your own pace",solo:'Learn independently',soloText:'Start with supplied bookings, messages and layouts. Follow a demonstration, choose an action and compare approaches.',group:"Pause and resume",groupText:"Study on your own schedule. Case choices and practice records stay in this browser so you can return and continue.",instructor:"Review with feedback",instructorText:"Review explanations for your choices, revisit the relevant method and try another situation.",programme:"Self-paced learning and self-checks",programmeText:"Ten topic modules and an integrated case can be studied independently. Follow the sequence or select a topic you need; cases, explanations, practice and feedback are supplied within the course.",assessmentText:"The 50-question self-check uses 80% overall and at least 3/5 per module. Use the feedback to choose what to review.",directory:'Course directory',scenario:'Start with this situation',outcomes:'Methods explained',method:'Method and actions',example:'A worked explanation',reason:'Why this works',card:'Personal quick reference',cardHelp:'Optionally keep reference notes for later use. Use fictional details during practice; notes stay in this browser.',print:'Print lesson materials',question:'questions',submit:'Submit and review',retake:'Practise again',retryExam:'Retake assessment',review:'Show questions to revisit',all:'Show all questions',answered:'answered',missing:'Answer every question first. The first unanswered question is highlighted.',correct:'Correct judgement',incorrect:'Revisit this skill',your:'Your choice',recommended:'Reference choice',learn:'Return to the skill',result:'Knowledge assessment result',practiceResult:'Practice feedback',passed:'Knowledge threshold met',revise:'Review the feedback and try again',skillNote:"Return to the relevant methods and repeat the self-check after reviewing.",saved:'Saved in this browser',notSaved:'Browser storage is unavailable; learning, assessment and printing still work.',empty:'No matching modules',sources:'Further reading and teaching references',sourceNote:'Scenarios and exercises are original RAVEN material. External guidance informs relevant topics; apply local emergency contacts and individual circumstances.',version:'Course version',continue:'Open module',questionsIntro:'Choose using the stated conditions, then open the explanation for that question. You may reconsider your choice. Complete all questions to see a summary of this practice round.',examIntro:'Each attempt selects 50 of 100 transfer questions, five per topic, including single choice, multiple selection and sequencing. Feedback follows submission; a retake prioritises questions not used in the previous attempt.',back:'Back to learning',next:'Next module',previous:'Previous module',module:'Module',correctCount:'correct',weak:'Priority review modules',complete:"This self-check is complete. Review feedback or continue learning.",note:'Practice notes',overall:'Overall',remaining:'remaining',practicalTitle:"Integrated case and self-check"}
};
const url=(lang,slug='',view='')=>'/training/'+lang+'/'+(slug?slug+'/':'')+(view?'?view='+view:'');
const anchor=id=>'skill-'+id.replace('.','-');
const link=(href,label,klass='')=>'<a class="'+klass+'" href="'+esc(href)+'">'+esc(label)+'</a>';
function sources(data,t){return '<details class="heat-sources"><summary>'+t.sources+'</summary><p>'+t.sourceNote+'</p><ul>'+data.sources.map(s=>'<li>'+link(s.url,s.title)+'</li>').join('')+'</ul></details>'}
function nav(data,lang,slug,t){const i=data.modules.findIndex(m=>m.slug===slug);return '<nav class="course-next">'+link(i>0?url(lang,data.modules[i-1].slug):url(lang),'← '+(i>0?t.previous:t.directory))+link(i<data.modules.length-1?url(lang,data.modules[i+1].slug):url(lang),(i<data.modules.length-1?t.next:t.directory)+' →')+'</nav>'}
function renderFieldLesson(l,lang){
 const f=l.fieldLesson;if(!f)return '';const z=lang==='zh',id=l.id.replace('.','-');
 return '<section class="heat-field-lesson" data-field-lesson="'+esc(l.id)+'"><h3>'+esc(f.title)+'</h3><figure><div class="heat-field-image-scroll"><img src="'+esc(f.diagram.src)+'" alt="'+esc(f.diagram.alt)+'" width="960" height="660" loading="lazy"></div><figcaption>'+esc(f.diagram.caption)+' '+link(f.diagram.src,z?'打开大图':'Open full-size diagram','heat-field-enlarge')+'</figcaption></figure><ol class="heat-field-steps">'+f.steps.map(t=>'<li>'+esc(t)+'</li>').join('')+'<div class="heat-field-check"><h4>'+esc(f.check.prompt)+'</h4><div class="heat-field-options">'+f.check.options.map((o,i)=>'<button type="button" data-field-choice="'+i+'" aria-pressed="false" aria-controls="field-feedback-'+id+'">'+esc(o.text)+'</button>').join('')+'</div><div id="field-feedback-'+id+'" class="heat-field-feedback" role="status" aria-live="polite" hidden></div><button type="button" class="heat-field-reset">'+(z?'重新选择':'Clear this choice')+'</button></div></section>';
}
function renderFieldNav(m,lang){const items=(m.lessons||[]).filter(l=>l.fieldLesson);if(!items.length)return '';return '<nav class="heat-field-nav" aria-label="'+(lang==='zh'?'本模块新增图解':'Illustrated applications in this module')+'"><strong>'+(lang==='zh'?'直接查看图解与案例：':'Explore illustrated applications:')+'</strong>'+items.map(l=>link('#'+anchor(l.id),l.id+' '+l.fieldLesson.title)).join('')+'</nav>'}
function renderLearningFocus(data,lang){const f=data.learningFocus;if(!f)return '';return '<section class="heat-learning-focus"><h2>'+esc(f.title)+'</h2><p>'+esc(f.text)+'</p><div class="heat-field-nav">'+f.links.map(l=>link(url(lang,l.lessonId.split('.')[0])+'#'+anchor(l.lessonId),l.title)).join('')+'</div></section>'}
function certificateInfo(lang,result=null){
 if(result)return certificateForm(lang);
 const z=lang==='zh';return '<aside class="heat-programme heat-certificate-info"><h2>'+(z?'HEAT 课程证书':'HEAT course certificate')+'</h2><p>'+(z?'通过最终综合测评后，填写证书姓名，即可自动生成并下载 HEAT 课程证书。':'After passing the final assessment, enter your name to automatically generate and download your HEAT course certificate.')+'</p></aside>';
}
export function renderHeat({data,lang,slug='',view='',richBody}){
 const t=copy[lang],z=lang==='zh';
 if(!slug)return '<section class="heat-shell shell" data-heat-page="overview"><header class="heat-hero"><div class="over">RAVEN / HEAT / PREPARED FOR THE UNPREDICTABLE</div><h1>'+t.title+'</h1><p>'+t.lead+'</p><div class="btns">'+link(url(lang,'01'),t.start+' ↗','btn red')+link(url(lang,'11','exam'),(z?'50题综合测评':'50-question assessment'),'btn')+'</div><ol class="heat-learning-route"><li>'+ (z?'查看情境与材料':'Explore the situation')+'</li><li>'+(z?'跟随示范作判断':'Follow a demonstration')+'</li><li>'+(z?'比较做法与结果':'Compare choices and outcomes')+'</li></ol></header><section class="heat-paths" aria-label="'+t.path+'">'+[['solo','soloText'],['group','groupText'],['instructor','instructorText']].map(([a,b])=>'<article><h2>'+t[a]+'</h2><p>'+t[b]+'</p></article>').join('')+'</section>'+'<div id="heat-resume"></div>'+renderLearningFocus(data,lang)+certificateInfo(lang)+'<div class="heat-course-tools"><label for="heat-search">'+t.directory+'</label><input id="heat-search" type="search" placeholder="'+t.search+'"></div><div class="heat-module-grid">'+data.modules.map(m=>'<a class="heat-module" data-heat-search="'+esc([m.title,...(m.lessons||[]).map(l=>l.title)].join(' ').toLowerCase())+'" href="'+url(lang,m.slug)+'">'+(m.sceneImage?'<img class="heat-module-photo" src="'+esc(m.sceneImage.src)+'" alt="" loading="lazy" width="480" height="270">':'')+'<span class="over">'+m.slug+' / HEAT</span><h2>'+esc(m.title.replace(/^\d+\s*\|\s*/,''))+'</h2><p>'+esc(m.scenario||t.practicalTitle)+'</p><small>'+esc(m.slug==='11'?(z?'连续情境 / 选择反馈 / 综合自测':'Evolving scenes / choice feedback / self-check'):(m.guided?(z?'连续情境 / 材料 / 逐项反馈':'Evolving scenes / materials / feedback'):(z?'主题讲解 / 模块练习':'Topic explanations / practice')))+'</small><b>'+t.continue+' ↗</b></a>').join('')+'</div><p id="heat-empty" hidden>'+t.empty+'</p><section class="heat-programme"><h2>'+t.programme+'</h2><p>'+t.programmeText+'</p><p>'+t.assessmentText+'</p></section>'+sources(data,t)+'<p class="heat-version">'+t.version+' '+esc(data.version)+'</p></section>';
 const m=data.modules.find(x=>x.slug===slug);if(!m)return '<section class="shell sec"><h1>404</h1>'+link(url(lang),t.directory)+'</section>';
 const quiz=(view==='practice'&&slug!=='11')||(view==='exam'&&slug==='11');
 const heading='<header class="heat-detail-head"><div class="over">RAVEN / HEAT / '+t.module+' '+m.slug+'</div><h1>'+esc(m.title.replace(/^\d+\s*\|\s*/,''))+'</h1><div class="heat-actions">'+link(url(lang),t.directory)+link(url(lang,slug),t.back)+(slug!=='11'?link(url(lang,slug,'practice'),z?'15题模块练习':'15-question practice'):link(url(lang,slug,'exam'),z?'50题综合测评':'50-question assessment'))+'<button type="button" id="heat-print">'+t.print+'</button></div></header>';
 if(quiz)return '<section class="heat-shell shell" data-heat-page="quiz">'+heading+'<p>'+t[view==='exam'?'examIntro':'questionsIntro']+'</p>'+(view==='exam'?certificateInfo(lang):'')+'<div id="heat-quiz" data-mode="'+view+'"></div><p id="heat-storage" role="status"></p></section>';
 const lessons=(m.lessons||[]).map((l,i)=>'<details class="heat-lesson" id="'+anchor(l.id)+'"'+(i===0||m.visual?.lessonId===l.id||l.fieldLesson?' open':'')+'><summary><span>'+esc(l.id)+'</span><h2>'+esc(l.title)+'</h2></summary><div class="heat-lesson-body">'+paragraphs(l.text)+renderOperations(l.operationSteps,lang)+renderFieldLesson(l,lang)+(m.visual?.lessonId===l.id?renderVisual(m.visual,lang):'')+(l.workedExample?'<aside class="heat-example"><h3>'+t.example+'</h3><p>'+esc(l.workedExample.situation)+'</p><p><strong>'+esc(l.workedExample.action)+'</strong></p><p class="heat-reason">'+esc(l.workedExample.reason)+'</p></aside>':'')+'</div></details>').join('');
 const card=m.fieldCard?'<section class="heat-action-card"><h2>'+t.card+'</h2><p>'+t.cardHelp+'</p>'+m.fieldCard.map((f,i)=>'<label class="heat-label" for="heat-card-'+i+'">'+esc(f)+'</label><textarea id="heat-card-'+i+'" data-heat-note="card-'+slug+'-'+i+'" rows="2" maxlength="1500"></textarea>').join('')+'</section>':'';
 const content=renderLearningPlan(m,lang)+renderSceneImage(m,lang)+renderFoundation(m.foundation,lang)+renderFieldNav(m,lang)+(m.lessons?(m.guided?renderGuided(m.guided,lang,slug):'')+(m.guided?'':'<section class="heat-scenario"><h2>'+t.scenario+'</h2><p>'+esc(m.scenario)+'</p></section>')+'<h2>'+t.outcomes+'</h2><ol class="heat-toc">'+m.lessons.map(l=>'<li>'+link('#'+anchor(l.id),l.title+(m.visual?.lessonId===l.id||l.fieldLesson?(z?' · 图解':' · Illustrated'):''))+'</li>').join('')+'</ol>'+lessons+renderLab(m.independentLab,slug,lang)+renderActivity(m.activity,lang,slug)+'<details class="heat-personal"><summary>'+(z?'个人参考记录（可选）':'Personal reference notes (optional)')+'</summary>'+card+'</details>':(m.guided?renderGuided(m.guided,lang,slug):'')+renderLab(m.independentLab,slug,lang)+renderActivity(m.activity,lang,slug)+richBody(m.body));
 return '<section class="heat-shell shell" data-heat-page="module">'+heading+(slug==='11'?certificateInfo(lang):'')+'<div class="article-content heat-learning">'+content+'<p id="heat-storage" role="status"></p>'+nav(data,lang,slug,t)+'</div>'+sources(data,t)+'</section>';
}
export function initHeat({data,lang,slug='',view='',root=document}){
 const t=copy[lang],base='raven:heat:'+(data.storageVersion||data.version)+':';let storage=true;
 const get=key=>{try{return JSON.parse(localStorage.getItem(base+key)||'null')}catch{storage=false;return null}};
 const set=(key,value)=>{try{localStorage.setItem(base+key,JSON.stringify(value))}catch{storage=false}status()};
 const status=()=>{const el=root.querySelector('#heat-storage');if(el)el.textContent=storage?t.saved:t.notSaved};
 const object=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const notes=object(get('notes'));
 root.querySelectorAll('[data-heat-note]').forEach(el=>{const key=el.dataset.heatNote;el.value=typeof notes[key]==='string'?notes[key]:'';el.addEventListener('input',()=>{notes[key]=el.value;set('notes',notes)})});
 let printClosed=[];
 const beforePrint=()=>{printClosed=[...root.querySelectorAll('.heat-lesson:not([open]),.heat-personal:not([open])')];printClosed.forEach(el=>el.open=true);root.querySelectorAll('[data-heat-note]').forEach(el=>{const text=document.createElement('div');text.className='heat-print-note';text.textContent=el.value||'—';el.after(text)})};
 const afterPrint=()=>{printClosed.forEach(el=>el.open=false);root.querySelectorAll('.heat-print-note').forEach(el=>el.remove());printClosed=[]};
 window.addEventListener('beforeprint',beforePrint);window.addEventListener('afterprint',afterPrint);
 root.querySelector('#heat-print')?.addEventListener('click',()=>window.print());
 const search=root.querySelector('#heat-search');search?.addEventListener('input',()=>{let found=0;root.querySelectorAll('[data-heat-search]').forEach(el=>{el.hidden=!el.dataset.heatSearch.includes(search.value.trim().toLowerCase());if(!el.hidden)found++});root.querySelector('#heat-empty').hidden=found>0});
 const reveal=hash=>{const id=hash.replace(/^#/,'');if(!id.startsWith('skill-'))return;const el=root.getElementById?root.getElementById(id):root.querySelector('#'+id);if(el?.tagName==='DETAILS'){el.open=true;el.scrollIntoView({block:'start'})}};
 root.querySelectorAll('.heat-toc a,.heat-picture-nav a,.heat-field-nav a').forEach(a=>a.addEventListener('click',()=>reveal(new URL(a.href).hash)));
 reveal(location.hash);status();
 const currentModule=data.modules.find(m=>m.slug===slug);
 if(currentModule){
  const prior=get('last-position');let lesson=prior?.slug===slug&&currentModule.lessons?.some(l=>l.id===prior.lesson)?prior.lesson:null;
  const remember=()=>set('last-position',{slug,lesson});if(prior?.slug!==slug)remember();
  root.querySelectorAll('.heat-lesson').forEach(el=>el.querySelector('summary')?.addEventListener('click',()=>{if(!el.open){lesson=el.id.replace('skill-','').replace('-','.');remember()}}));
  root.querySelectorAll('.heat-toc a,.heat-field-nav a,.heat-picture-nav a').forEach(a=>a.addEventListener('click',()=>{const id=new URL(a.href).hash.replace('#skill-','').replace('-','.');if(currentModule.lessons?.some(l=>l.id===id)){lesson=id;remember()}}));
  initLab({a:currentModule.independentLab,slug,lang,root,get,set,version:data.questionBankVersion||data.version});
 }else{
  const last=get('last-position'),m=data.modules.find(m=>m.slug===last?.slug),host=root.querySelector('#heat-resume');
  if(m&&host){const l=m.lessons?.find(l=>l.id===last.lesson);host.innerHTML='<a class="btn" href="'+url(lang,m.slug)+(last.section==='heat-independent'?'#heat-independent':l?'#'+anchor(l.id):'')+'">'+(lang==='zh'?'继续上次的位置：':'Resume: ')+esc(l?l.title:m.title)+'</a>'}
 }

 root.querySelectorAll('[data-visual-target]').forEach(button=>button.addEventListener('click',()=>{const section=button.closest('.heat-visual');section.querySelectorAll('.heat-visual-frame').forEach(f=>f.hidden=f.id!==button.dataset.visualTarget);section.querySelectorAll('[data-visual-target]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))}));
 for(const l of data.modules.find(m=>m.slug===slug)?.lessons||[]){
  const section=root.querySelector('[data-field-lesson="'+l.id+'"]');if(!section)continue;
  const f=l.fieldLesson,key='field:'+(data.questionBankVersion||data.version)+':'+l.id,feedback=section.querySelector('.heat-field-feedback');
  const show=n=>{section.querySelectorAll('[data-field-choice]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.fieldChoice)===n)));const option=Number.isInteger(n)?f.check.options[n]:null;feedback.hidden=!option;feedback.textContent=option?option.feedback:''};
  show(get(key));section.querySelectorAll('[data-field-choice]').forEach(button=>button.addEventListener('click',()=>{const n=Number(button.dataset.fieldChoice);set(key,n);show(n)}));
  section.querySelector('.heat-field-reset').addEventListener('click',()=>{set(key,null);show(null)});
 }
 const guided=data.modules.find(m=>m.slug===slug)?.guided;
 if(guided&&root.querySelector('#heat-guided'))initGuided({guided,lang,root,get,set,moduleId:slug});
 const activity=data.modules.find(m=>m.slug===slug)?.activity;
 if(activity&&root.querySelector('#heat-activity'))initActivity({activity,lang,root,get,set,moduleId:slug});
 const host=root.querySelector('#heat-quiz');if(!host)return;
 const mode=host.dataset.mode,key='attempt:'+(data.questionBankVersion||data.version)+':'+mode+':'+(mode==='exam'?'all':slug);
 const all=data.questions.filter(q=>q.mode===mode&&(mode==='exam'||q.module===slug)),byId=new Map(all.map(q=>[q.id,q]));
 const raw=get(key);let pool=selectQuestions(data,mode,slug);
 if(mode==='exam'&&Array.isArray(raw?.order)&&raw.order.length===50){const prior=raw.order.map(id=>byId.get(id));if(prior.every(Boolean)&&Array.from({length:10},(_,i)=>prior.filter(q=>q.module===String(i+1).padStart(2,'0')).length).every(n=>n===5))pool=prior;}
 const fresh=(previous=[])=>{pool=selectQuestions(data,mode,slug,Math.random,previous);return {order:pool.map(q=>q.id),options:Object.fromEntries(pool.map(q=>[q.id,shuffle(q.options.map((_,i)=>i))])),answers:{},submitted:false}};
 let attempt=restoreAttempt(raw,pool)||fresh(),onlyWrong=false;
 const revealed=new Set();let certificateCleanup=()=>{};
 function draw(){
  certificateCleanup();
  const result=gradeQuestions(pool,attempt.answers,data.programme);
  host.innerHTML=(attempt.submitted?'<section class="heat-result" tabindex="-1" id="heat-result"><div class="over">'+(mode==='exam'?t.result:t.practiceResult)+'</div><h2>'+result.percent+'% <small>'+result.correct+' / '+result.total+'</small></h2><p>'+(mode==='exam'?(result.passed?t.passed:t.revise):t.practiceResult)+'</p>'+(mode==='exam'&&result.passed?certificateInfo(lang,result,data):'')+'<p>'+t.skillNote+'</p><div class="heat-score-grid">'+Object.entries(result.modules).sort().map(([id,m])=>'<div><span>'+t.module+' '+id+'</span><strong>'+m.correct+'/'+m.total+'</strong></div>').join('')+'</div>'+(result.gaps.length?'<p>'+t.weak+'：'+result.gaps.join(', ')+'</p>':'')+'<div class="heat-actions"><button id="heat-retake" type="button">'+(mode==='exam'?t.retryExam:t.retake)+'</button><button id="heat-review" type="button">'+(onlyWrong?t.all:t.review)+'</button></div></section>':'<p id="heat-answer-count" role="status">'+result.answered+' / '+result.total+' '+t.answered+'</p>')+
  '<form id="heat-question-form" novalidate>'+attempt.order.map((id,i)=>{const q=byId.get(id),a=attempt.answers[id],correct=rightAnswer(q,a),hide=onlyWrong&&correct;
   return '<fieldset class="heat-question" id="question-'+id+'"'+(hide?' hidden':'')+'><legend><span>'+String(i+1).padStart(2,'0')+' / '+pool.length+' · '+t.module+' '+q.module+'</span>'+esc(q.prompt).replace(/\n/g,'<br>')+'</legend><p class="heat-question-type">'+(q.type==='multi'?(lang==='zh'?'多选：选出全部符合项':'Multiple selection: select all supported options'):q.type==='order'?(lang==='zh'?'排序：每个动作使用一次':'Sequence: use every action once'):(lang==='zh'?'单选：选出最符合条件的一项':'Single choice: select the best-supported option'))+'</p>'+answerControls(q,a,{name:'q-'+id,disabled:attempt.submitted,order:attempt.options[id],lang})+' '+(!attempt.submitted&&mode==='practice'?'<button class="heat-explain" type="button" data-heat-explain="'+esc(id)+'">'+(lang==='zh'?'查看本题讲解':'Explain this question')+'</button>':'')+((attempt.submitted||revealed.has(id))?'<div class="heat-feedback" tabindex="-1" id="feedback-'+esc(id)+'"><strong>'+(correct?t.correct:t.incorrect)+'</strong><p>'+t.your+'：'+esc(answerText(q,a))+'</p>'+(!correct?'<p>'+t.recommended+'：'+esc(answerText(q,q.answer))+'</p>':'')+'<p>'+esc((q.type==='single'?q.feedback?.[a]:null)||q.explanation)+'</p>'+link(url(lang,q.module)+'#'+anchor(q.lessonId),t.learn+' '+q.lessonId)+'</div>':'')+'</fieldset>';
  }).join('')+'<p id="heat-quiz-error" role="alert"></p>'+(!attempt.submitted?'<button class="btn red" type="submit" id="heat-submit">'+t.submit+'</button>':'')+'</form>';
  if(mode==='exam'&&attempt.submitted&&result.passed)certificateCleanup=initCertificate({host,lang,result,version:data.version,record:attempt.certificate,onSave:cert=>{attempt.certificate=cert;set(key,attempt)}});
  host.querySelector('#heat-question-form').addEventListener('change',e=>{if(attempt.submitted||!e.target.matches('input,select'))return;const id=e.target.name.slice(2),q=byId.get(id);if(!q)return;const field=host.querySelector('#question-'+id);attempt.answers[id]=readAnswer(field,q);set(key,attempt);host.querySelector('#heat-answer-count').textContent=gradeQuestions(pool,attempt.answers,data.programme).answered+' / '+pool.length+' '+t.answered;host.querySelector('#heat-quiz-error').textContent='';if(revealed.has(id)){revealed.delete(id);const focusIndex=[...field.querySelectorAll('input,select')].indexOf(e.target);draw();host.querySelectorAll('#question-'+id+' input,#question-'+id+' select')[focusIndex]?.focus()}});
  host.querySelectorAll('[data-heat-explain]').forEach(button=>button.addEventListener('click',()=>{
   const id=button.dataset.heatExplain;
   if(!validAnswer(byId.get(id),attempt.answers[id])){host.querySelector('#heat-quiz-error').textContent=lang==='zh'?'请先完成本题；排序时每个动作使用一次。':'Complete this question first; use each action once in a sequence.';host.querySelector('#question-'+id+' input,#question-'+id+' select').focus();return}
   revealed.add(id);draw();host.querySelector('#feedback-'+id).focus();
  }));
  host.querySelector('#heat-question-form').addEventListener('submit',e=>{e.preventDefault();if(attempt.submitted)return;const missing=attempt.order.find(id=>!validAnswer(byId.get(id),attempt.answers[id]));if(missing){host.querySelector('#heat-quiz-error').textContent=t.missing;const field=host.querySelector('#question-'+missing);field.scrollIntoView({block:'center'});field.querySelector('input,select').focus();return}attempt.submitted=true;set(key,attempt);draw();host.querySelector('#heat-result').focus();host.querySelector('#heat-result').scrollIntoView({block:'start'})});
  host.querySelector('#heat-retake')?.addEventListener('click',()=>{attempt=fresh(attempt.order);onlyWrong=false;revealed.clear();set(key,attempt);draw();host.querySelector('input,select')?.focus()});
  host.querySelector('#heat-review')?.addEventListener('click',()=>{onlyWrong=!onlyWrong;draw()});
 }
 draw();set(key,attempt);
}

function paragraphs(text){return String(text||'').split(/\n\s*\n/).map(p=>'<p>'+esc(p)+'</p>').join('')}
function sceneMap(labels,lang){
 const title=lang==='zh'?'场所位置示意':'Location diagram';
 return '<figure class="heat-scene-map"><svg viewBox="0 0 640 340" role="img" aria-labelledby="heat-map-title heat-map-desc"><title id="heat-map-title">'+title+'</title><desc id="heat-map-desc">'+esc(labels[0]+'. '+labels[1]+', '+labels[2]+': '+labels[5]+'. '+labels[3]+' → '+labels[4]+': '+labels[6])+'.</desc><rect x="10" y="10" width="620" height="208" rx="12" fill="#18252e" stroke="#617780"/><text x="30" y="40" fill="#a6c3cf" font-size="22">'+esc(labels[5])+'</text><rect x="30" y="65" width="580" height="54" rx="6" fill="#30454f"/><text x="320" y="98" text-anchor="middle" fill="#fff" font-size="26">'+esc(labels[0])+'</text><rect x="30" y="145" width="280" height="50" rx="6" fill="#1e3731"/><text x="170" y="176" text-anchor="middle" fill="#d3f0df" font-size="22">'+esc(labels[1])+'</text><rect x="330" y="145" width="280" height="50" rx="6" fill="#1e3731"/><text x="470" y="176" text-anchor="middle" fill="#d3f0df" font-size="22">'+esc(labels[2])+'</text><path d="M320 219v48" stroke="#e2b387" stroke-width="3"/><path d="m313 259 7 9 7-9" fill="none" stroke="#e2b387" stroke-width="3"/><text x="340" y="248" fill="#e2b387" font-size="22">'+esc(labels[3])+'</text><rect x="10" y="279" width="620" height="51" rx="8" fill="#302b27" stroke="#8c7661"/><text x="320" y="310" text-anchor="middle" fill="#e8d5c1" font-size="24">'+esc(labels[4]+' · '+labels[6])+'</text></svg><figcaption>'+ (lang==='zh'?'先看清自己在哪里，以及当前位置有哪些可用帮助。':'Locate yourself and identify the help available at your present position.')+'</figcaption></figure>';
}
function renderGuided(g,lang,slug){
 const z=lang==='zh';
 return '<section id="heat-guided" class="heat-guided"><header><p class="over">'+(z?'跟随一个具体情境':'FOLLOW A WORKED SITUATION')+'</p><h2 tabindex="-1" id="heat-guided-heading">'+esc(g.title)+'</h2><p>'+esc(g.intro)+'</p><p class="heat-fiction">'+esc(g.notice)+'</p></header>'+(g.mapLabels?sceneMap(g.mapLabels,lang):renderPresentation(g.presentation))+
 '<nav class="heat-scene-nav" aria-label="'+(z?'情境章节':'Scenario chapters')+'">'+g.stages.map((s,i)=>'<button type="button" data-heat-stage="'+i+'" aria-controls="scene-'+s.id+'"'+(i===0?' aria-current="step"':'')+'>'+esc(s.title)+'</button>').join('')+'</nav>'+
 g.stages.map((s,i)=>'<section class="heat-scene" id="scene-'+s.id+'"'+(i?' hidden':'')+'><h3>'+esc(s.title)+'</h3><p class="heat-scene-brief">'+esc(s.brief)+'</p><h4>'+(z?'你手边的材料':'The material available to you')+'</h4><div class="heat-evidence">'+s.documents.map(d=>'<article><h5>'+esc(d.title)+'</h5>'+paragraphs(d.body)+'</article>').join('')+'</div><div class="heat-coaching"><h4>'+(z?'先把这几件事看清楚':'What to notice first')+'</h4>'+s.teaching.map(paragraphs).join('')+'</div><div class="heat-dialogue"><h4>'+esc(s.demoTitle)+'</h4>'+s.dialogue.map(d=>'<p><strong>'+esc(d.speaker)+'</strong><span>'+esc(d.text)+'</span></p>').join('')+'</div>'+s.decisions.map(d=>'<section class="heat-decision" id="decision-'+d.id+'"><h4>'+esc(d.prompt)+'</h4><div class="heat-choice-list">'+d.options.map((o,n)=>'<button type="button" data-heat-decision="'+d.id+'" data-choice="'+n+'" aria-pressed="false">'+esc(o.text)+'</button>').join('')+'</div><div class="heat-choice-feedback" id="decision-feedback-'+d.id+'" tabindex="-1" hidden></div><details class="heat-compare" hidden><summary>'+(z?'比较这些做法':'Compare these approaches')+'</summary>'+d.options.map(o=>'<p><strong>'+esc(o.text)+'</strong><br>'+esc(o.feedback)+'</p>').join('')+'</details><a class="heat-method-link" href="'+(d.lessonId.split('.')[0]===slug?'':url(lang,d.lessonId.split('.')[0]))+'#'+anchor(d.lessonId)+'">'+(z?'查看相关方法':'Read the related method')+' '+d.lessonId+'</a></section>').join('')+'<p class="heat-scene-transition">'+esc(s.transition)+'</p>'+(i<g.stages.length-1?'<button type="button" class="heat-next-scene" data-heat-stage="'+(i+1)+'">'+(z?'继续看下一段情境':'Continue to the next scene')+' →</button>':'')+'</section>').join('')+
 '<aside class="heat-takeaway"><h3>'+esc(g.takeawayTitle)+'</h3><ul>'+g.takeaway.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></aside><button type="button" class="heat-reset-scene" id="heat-guided-reset">'+(z?'清除本案例选择，重新查看':'Clear choices and revisit this case')+'</button></section>';
}
export function restoreGuided(raw,g){
 const state={stage:0,answers:{}};
 if(raw&&Number.isInteger(raw.stage)&&raw.stage>=0&&raw.stage<g.stages.length)state.stage=raw.stage;
 for(const d of g.stages.flatMap(s=>s.decisions)){const n=raw?.answers?.[d.id];if(Number.isInteger(n)&&n>=0&&n<d.options.length)state.answers[d.id]=n}
 return state;
}
function initGuided({guided:g,lang,root,get,set,moduleId}){
 const host=root.querySelector('#heat-guided'),key='guided:'+moduleId;let state=restoreGuided(get(key),g);
 const decisions=new Map(g.stages.flatMap(s=>s.decisions).map(d=>[d.id,d]));
 const showStage=(index,focus=false)=>{state.stage=index;g.stages.forEach((s,i)=>{host.querySelector('#scene-'+s.id).hidden=i!==index});host.querySelectorAll('.heat-scene-nav [data-heat-stage]').forEach(b=>{if(Number(b.dataset.heatStage)===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});if(focus){host.querySelector('#heat-guided-heading').focus();host.querySelector('.heat-scene-nav').scrollIntoView({block:'start'})}};
 const showChoice=(id,n,focus=false)=>{
  const d=decisions.get(id),o=d.options[n],box=host.querySelector('#decision-'+id),feedback=box.querySelector('.heat-choice-feedback');
  box.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.choice)===n)));
  feedback.hidden=false;feedback.innerHTML='<strong>'+(o.supported?(lang==='zh'?'这个选择在题设条件下可行':'This works under the stated conditions'):(lang==='zh'?'这个做法还缺少什么':'What this approach still needs'))+'</strong><p>'+esc(o.feedback)+'</p>';
  box.querySelector('.heat-compare').hidden=false;if(focus)feedback.focus();
 };
 host.querySelectorAll('[data-heat-stage]').forEach(b=>b.addEventListener('click',()=>{showStage(Number(b.dataset.heatStage),true);set(key,state)}));
 host.querySelectorAll('[data-heat-decision]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.heatDecision,n=Number(b.dataset.choice);state.answers[id]=n;showChoice(id,n,true);set(key,state)}));
 host.querySelector('#heat-guided-reset').addEventListener('click',()=>{state={stage:0,answers:{}};host.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed','false'));host.querySelectorAll('.heat-choice-feedback').forEach(el=>{el.hidden=true;el.innerHTML=''});host.querySelectorAll('.heat-compare').forEach(el=>{el.hidden=true;el.open=false});showStage(0,true);set(key,state)});
 showStage(state.stage);for(const [id,n] of Object.entries(state.answers))showChoice(id,n);
 // Method links reveal the same stable reference anchors used by the question bank.
 host.querySelectorAll('.heat-method-link').forEach(a=>a.addEventListener('click',()=>{const el=root.querySelector(new URL(a.href).hash);if(el)el.open=true}));
}

function renderPresentation(p){
 if(!p)return '';
 return '<section class="heat-presentation heat-presentation-'+esc(p.kind)+'"><h3>'+esc(p.title)+'</h3><div class="heat-material-cards">'+p.items.map((item,i)=>'<article><span>'+String(i+1).padStart(2,'0')+'</span><h4>'+esc(item.title)+'</h4>'+paragraphs(item.body)+'</article>').join('')+'</div></section>';
}

function renderFoundation(f,lang){
 if(!f)return '';
 return '<section class="heat-foundation" aria-labelledby="heat-foundation-heading"><h2 id="heat-foundation-heading">'+esc(f.title)+'</h2><div class="heat-material-cards">'+f.items.map(i=>'<article><h3>'+esc(i.term)+'</h3>'+paragraphs(i.meaning)+'<p class="heat-foundation-example"><strong>'+(lang==='zh'?'例如：':'For example: ')+'</strong>'+esc(i.example)+'</p></article>').join('')+'</div></section>';
}

function renderActivity(a,lang,slug){
 if(!a)return '';
 const z=lang==='zh';
 return '<section id="heat-activity" class="heat-activity"><header><p class="over">'+(z?'把方法用在新情境里':'APPLY THE METHOD')+'</p><h2>'+esc(a.title)+'</h2><p>'+esc(a.intro)+'</p></header><div id="heat-activity-work"></div><p>'+link(url(lang,a.lessonId.split('.')[0])+'#'+anchor(a.lessonId),(z?'返回相关方法 ':'Revisit the method ')+a.lessonId)+'</p></section>';
}
// Reconstruct paths from valid choices. Stored node IDs or feedback are never trusted.
export function restoreActivity(raw,a){
 if(a.type==='branch'){
  const trail=[],seen=new Set();let id=a.start;
  for(const choice of Array.isArray(raw?.trail)?raw.trail:[]){
   const node=a.nodes.find(n=>n.id===id);
   if(!node||seen.has(id)||!Number.isInteger(choice)||!node.options[choice])break;
   const next=node.options[choice].next;
   if(!a.nodes.some(n=>n.id===next)||seen.has(next)||next===id)break;
   seen.add(id);trail.push(choice);id=next;
   if(trail.length>=a.nodes.length)break;
  }
  return {trail};
 }
 const answers={};
 for(const item of a.items){const v=raw?.answers?.[item.id];
  if(a.type==='select'){if(typeof v==='boolean')answers[item.id]=v;}
  else if(Number.isInteger(v)&&v>=0&&v<a.categories.length)answers[item.id]=v;
 }
 return {answers,checked:raw?.checked===true&&(a.type==='select'||a.items.every(i=>Number.isInteger(answers[i.id])))};
}
function initActivity({activity:a,lang,root,get,set,moduleId}){
 const z=lang==='zh',host=root.querySelector('#heat-activity-work'),key='activity:'+a.version+':'+moduleId;
 let state=restoreActivity(get(key),a);
 const resetLabel=z?'重做本练习':'Restart this activity';
 const save=()=>set(key,state);
 const focus=selector=>{const el=host.querySelector(selector);el?.focus()};
 function draw(){
  if(a.type==='branch'){
   let node=a.nodes.find(n=>n.id===a.start);const history=[];
   for(const choice of state.trail){const o=node.options[choice];history.push({node,choice,o});node=a.nodes.find(n=>n.id===o.next);}
   host.innerHTML=(history.length?'<details class="heat-path-history"><summary>'+(z?'查看走过的选择':'Review your path')+' ('+history.length+')</summary><ol>'+history.map(({node,o})=>'<li><strong>'+esc(node.title)+'</strong><p>'+esc(o.text)+'</p><p>'+esc(o.feedback)+'</p></li>').join('')+'</ol></details>':'')+
    '<section class="heat-branch-node" data-node="'+esc(node.id)+'"><h3 id="heat-activity-focus" tabindex="-1">'+esc(node.title)+'</h3>'+(history.length?'<aside class="heat-branch-feedback"><strong>'+(z?'上一步的影响':'Effect of your last choice')+'</strong><p>'+esc(history.at(-1).o.feedback)+'</p></aside>':'')+paragraphs(node.body)+'<div class="heat-choice-list">'+node.options.map((o,i)=>'<button type="button" data-branch-choice="'+i+'">'+esc(o.text)+'</button>').join('')+'</div>'+(!node.options.length?'<p class="heat-activity-end">'+(z?'你已走完这一条路径。可返回比较其他选择。':'You have reached the end of this path. Go back to compare other choices.')+'</p>':'')+'</section><div class="heat-actions">'+(history.length?'<button type="button" id="heat-activity-back">'+(z?'返回上一步，重新选择':'Go back and reconsider')+'</button>':'')+'<button type="button" id="heat-activity-reset">'+resetLabel+'</button></div>';
   host.querySelectorAll('[data-branch-choice]').forEach(b=>b.addEventListener('click',()=>{state=restoreActivity({trail:[...state.trail,Number(b.dataset.branchChoice)]},a);save();draw();focus('#heat-activity-focus')}));
   host.querySelector('#heat-activity-back')?.addEventListener('click',()=>{state.trail.pop();save();draw();focus('#heat-activity-focus')});
  }else{
   const hit=i=>a.type==='select'?Boolean(state.answers[i.id])===i.required:state.answers[i.id]===i.answer;
   host.innerHTML='<form id="heat-activity-form" novalidate><p>'+(a.type==='select'?(z?'选择所有符合题意的内容，再查看逐项反馈。':'Select all suitable items, then review each explanation.'):(z?'为每条材料选择一种分类，再查看讲解。':'Choose one category per item, then review the explanations.'))+'</p><div class="heat-activity-items">'+a.items.map(i=>'<div class="heat-activity-item"><label for="activity-'+esc(i.id)+'">'+(a.type==='select'?'<input type="checkbox" id="activity-'+esc(i.id)+'" data-activity-item="'+esc(i.id)+'"'+(state.answers[i.id]?' checked':'')+'> ':'')+esc(i.text)+'</label>'+(a.type==='classify'?'<select id="activity-'+esc(i.id)+'" data-activity-item="'+esc(i.id)+'"><option value="">'+(z?'请选择分类':'Choose a category')+'</option>'+a.categories.map((c,n)=>'<option value="'+n+'"'+(state.answers[i.id]===n?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select>':'')+(state.checked?'<div class="heat-activity-feedback"><strong>'+esc(hit(i)?(z?'这一项判断合适':'This judgement fits'):(a.type==='select'?(i.required?(z?'这一项需要补上':'Include this item'):(z?'这一项应去掉':'Leave this item out')):(z?'重新比较这一项':'Reconsider this item')))+'</strong>'+(a.type==='classify'?'<p>'+(z?'参考分类：':'Reference category: ')+esc(a.categories[i.answer])+'</p>':'')+'<p>'+esc(i.feedback)+'</p></div>':'')+'</div>').join('')+'</div><p id="heat-activity-error" role="alert"></p><div class="heat-actions"><button type="submit">'+(z?'查看逐项反馈':'Review each item')+'</button><button type="button" id="heat-activity-reset">'+resetLabel+'</button></div>'+(state.checked?'<p id="heat-activity-focus" tabindex="-1" role="status">'+(z?'已显示逐项讲解。修改选择后可以再次检查。':'Explanations are shown for every item. Change your choices and check again.')+'</p>':'')+'</form>';
   host.querySelectorAll('[data-activity-item]').forEach(el=>el.addEventListener('change',()=>{
    const id=el.dataset.activityItem;
    if(a.type==='select')state.answers[id]=el.checked;else if(el.value==='')delete state.answers[id];else state.answers[id]=Number(el.value);
    const redraw=state.checked;state.checked=false;save();if(redraw){draw();focus('#activity-'+id)}else host.querySelector('#heat-activity-error').textContent='';
   }));
   host.querySelector('#heat-activity-form').addEventListener('submit',e=>{e.preventDefault();const missing=a.type==='classify'&&a.items.find(i=>!Number.isInteger(state.answers[i.id]));if(missing){host.querySelector('#heat-activity-error').textContent=z?'请先为每条材料选择分类。':'Choose a category for every item first.';focus('#activity-'+missing.id);return;}state.checked=true;save();draw();focus('#heat-activity-focus')});
  }
  host.querySelector('#heat-activity-reset').addEventListener('click',()=>{state=restoreActivity(null,a);save();draw();focus(a.type==='branch'?'#heat-activity-focus':'[data-activity-item]')});
 }
 draw();
}

function visualDrawing(kind,changed,id,lang){
 const z=lang==='zh';
 const rect=(x,y,w,h,fill='#dce4e8',rx=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="#455766" stroke-width="3"/>`;
 const line=(d,color='#24748a',dash='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="7" ${dash?'stroke-dasharray="'+dash+'"':''} stroke-linecap="round" stroke-linejoin="round"/>`;
 const text=(x,y,t,size=24)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="#203442" font-family="system-ui,sans-serif">${esc(t)}</text>`;
 const person=(x,y,color='#355d73',dashed=false)=>`<g transform="translate(${x} ${y})" ${dashed?'opacity=".6" stroke-dasharray="5 5"':''}><circle cx="0" cy="-30" r="13" fill="#d3ae8c" stroke="#455766" stroke-width="2"/>${line('M0 -12V28M-22 8L0 -8L22 8M0 28L-15 59M0 28L15 59',color,dashed?'5 5':'')}</g>`;
 const badge=(x,y,n)=>`<circle cx="${x}" cy="${y}" r="19" fill="#173b50"/>`+`<text x="${x}" y="${y+8}" text-anchor="middle" fill="white" font-size="24" font-family="system-ui">${n}</text>`;
 const arrow=d=>`<path d="${d}" fill="none" stroke="#187183" stroke-width="7" stroke-dasharray="12 7" marker-end="url(#${id}-arrow)"/>`;
 const door=(x,y)=>rect(x,y,58,14,'#75b9ab',2)+line(`M${x} ${y}v-47l47 47`,'#455766');
 const phone=(x,y)=>rect(x,y,58,94,'#223a50',9)+rect(x+7,y+12,44,62,changed?'#8c9ba4':'#b8d8e1',2)+text(x+29,y+56,changed?'0%':'80%',16);
 const card=(x,y)=>rect(x,y,90,55,'#fff4cd',3)+line(`M${x+12} ${y+15}h62M${x+12} ${y+30}h42`,'#8b7d5a');
 let s='';
 if(kind==='kit'){
  s=rect(50,75,280,300,'#e5c49e',24)+line('M125 75V40H255V75','#78604b')+rect(83,120,214,218,'#f6e7d4',15)+phone(110,150)+(changed?'':card(180,260))+badge(105,110,1)+badge(changed?480:280,changed?185:320,2);
  s+=rect(410,235,275,145,'#9eb2bb',22)+line('M490 235v-50h110v50','#455766')+rect(435,280,220,65,'#c8d7dd',10)+(changed?card(475,205):'')+badge(685,270,3)+text(190,425,z?'手机袋':'Phone pouch')+text(545,425,z?'随身包的另一处':'Separate bag pocket');
  if(changed)s+=arrow('M290 270Q350 180 445 220');
 }else if(kind==='hall'){
  s=rect(30,55,700,345,'#eef0e9')+rect(230,75,280,70,'#c6d6dc')+person(370,88)+text(370,185,z?'服务台':'Service desk')+door(45,400)+door(647,400)+person(360,280)+person(410,295)+(changed?'':badge(330,265,1))+badge(525,105,2);
  s+=rect(65,90,95,95,'#dad6c8')+rect(570,90,115,95,'#dad6c8');
  if(changed){s+=rect(545,285,100,60,'#d8ac82')+line('M555 280v-25h75v25','#455766')+person(660,225)+person(700,260)+badge(605,260,1)+arrow('M345 310H160Q90 310 75 388')+badge(130,370,3);}else{s+=arrow('M420 320H640Q675 320 675 388')+badge(700,370,3);}
 }else if(kind==='day'){
  s=line('M65 310H700','#728691')+rect(70,155,125,90,'#c6d8df')+line('M85 155l24-35h55l20 35','#455766')+rect(590,130,115,115,'#e1ccb1')+line('M580 130l68-50 68 50','#455766')+rect(628,195,35,50,'#94b4bb')+rect(300,105,150,140,'#c7d6cb')+rect(320,130,30,45)+rect(400,130,30,45)+rect(360,190,30,55,'#8aa8b8');
  s+=text(130,285,'08:00')+text(375,285,changed?'10:00–16:00':'10:00–14:00')+text(650,285,changed?'18:00':'16:00')+arrow('M200 210H280')+arrow('M470 210H570')+badge(130,350,1)+badge(375,350,2)+badge(650,350,3);
  s+=text(380,420,changed?(z?'司机服务至17:00：返程超时':'Driver ends 17:00: return too late'):(z?'图中未计休息、上下车与延误':'Allow extra time for breaks and delays'),22);
 }else if(kind==='hotel'){
  s=rect(40,70,680,320,'#ecebe3');for(const x of [180,320,460])s+=rect(x,80,115,120,'#d8ded6')+rect(x+12,100,50,75,'#f8f7f0')+rect(x+16,105,42,20,'#c8d8e0')+door(x+35,200);
  s+=rect(50,250,100,125,'#bfd2d8')+rect(610,250,100,125,'#bfd2d8');for(let y=265;y<370;y+=18)s+=line(`M65 ${y}h70M625 ${y}h70`,'#748e9b');
  s+=person(370,237)+badge(375,78,1)+badge(100,420,2)+badge(660,420,3)+text(100,235,z?'楼梯':'Stairs')+text(660,235,z?'楼梯':'Stairs');
  if(changed)s+=line('M605 255l50 60M655 255l-50 60','#aa513b')+arrow('M350 285H165L120 310');else s+=arrow('M350 285H170')+arrow('M400 285H590');
 }else if(kind==='aid'){
  s=rect(30,60,700,340,'#edf0e8')+rect(65,90,210,70,'#b8cdd5')+text(170,195,z?'服务台':'Service desk')+door(620,400)+text(650,445,z?'北门':'North door');
  s+=rect(105,275,110,45,'#c7b59e')+person(155,240,'#8d6c4d')+person(250,260)+badge(80,240,1);
  if(changed){s+=person(400,240)+rect(416,198,18,30,'#223a50',2)+badge(450,220,2)+person(660,300)+badge(710,320,3)+arrow('M470 310H610');}else{s+=person(365,265)+person(475,265)+badge(420,215,2)+badge(675,355,3);}
 }else if(kind==='people'){
  s=rect(30,55,700,345,'#edf0e8')+rect(50,90,165,95,'#ccbda8')+text(130,130,z?'咖啡厅':'Café')+rect(50,265,145,65,'#b6ced4')+text(120,365,z?'西门':'West')+text(650,365,z?'东门':'East');
  for(const x of [560,620,680])s+=person(x,260);s+=badge(620,195,1);
  if(changed)s+=person(250,290,'#786454')+badge(220,235,3)+text(130,225,'18:10')+text(130,165,z?'旧位置':'Old location',20)+badge(225,100,2)+arrow('M230 210L230 245');else s+=person(265,155,'#786454',true)+text(130,225,'17:20')+badge(285,95,2)+badge(105,285,3);
 }
 return `<svg viewBox="0 0 760 470" role="img" aria-labelledby="${id}-title ${id}-desc"><title id="${id}-title">${esc(z?'环境与动作示意':'Environment and action diagram')}</title><desc id="${id}-desc">${esc(z?'数字对应下方文字说明；图中箭头仅表示本案例给定的路线或动作。':'Numbers match the descriptions below. Arrows show only the route or action specified in this case.')}</desc><defs><marker id="${id}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#187183"/></marker></defs><rect width="760" height="470" rx="12" fill="#f7f5ef"/>${s}</svg>`;
}
function renderVisual(v,lang){
 if(!v)return '';
 const id='visual-'+v.kind;
 return '<section class="heat-visual" id="'+id+'"><h3>'+esc(v.title)+'</h3><p>'+esc(v.notice)+'</p>'+(v.photo?'<figure class="heat-operation-photo"><div class="heat-photo-scroll" tabindex="0" role="region" aria-label="'+esc(v.photo.alt)+'"><img src="'+esc(v.photo.src)+'" alt="'+esc(v.photo.alt)+'" width="2172" height="724" loading="lazy"></div><figcaption>'+esc(v.photo.caption)+'</figcaption></figure>':'')+'<div class="heat-visual-controls" role="group" aria-label="'+esc(v.title)+'">'+v.frames.map((f,i)=>'<button type="button" data-visual-target="'+id+'-'+i+'" aria-controls="'+id+'-'+i+'" aria-pressed="'+(i===0)+'">'+esc(f.title)+'</button>').join('')+'</div>'+v.frames.map((f,i)=>'<figure class="heat-visual-frame" id="'+id+'-'+i+'"'+(i?' hidden':'')+'>'+visualDrawing(v.kind,i===1,id+'-'+i,lang)+'<figcaption><strong>'+esc(f.title)+'</strong><p>'+esc(f.caption)+'</p><ul>'+f.points.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul></figcaption></figure>').join('')+'</section>';
}

function renderSceneImage(m,lang){
 const p=m.sceneImage;if(!p)return '';const z=lang==='zh';
 return '<nav class="heat-picture-nav" aria-label="'+(z?'本模块图示':'Module illustrations')+'">'+link('#heat-scene-illustration',z?'场景图':'Scene illustration')+(m.visual?link('#'+anchor(m.visual.lessonId),z?'操作与状态图解':'Actions and changing conditions'):'')+'</nav><section class="heat-image-lesson" id="heat-scene-illustration"><h2>'+esc(p.title)+'</h2><figure class="heat-scene-photo"><div'+(p.wide?' class="heat-photo-scroll" tabindex="0" role="region" aria-label="'+esc(p.alt)+'"':'')+'><img src="'+esc(p.src)+'" alt="'+esc(p.alt)+'" width="'+p.width+'" height="'+p.height+'" loading="eager" fetchpriority="high"></div><figcaption>'+esc(p.caption)+'</figcaption></figure><ul class="heat-look-points">'+p.points.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><p class="heat-fiction">'+esc(p.notice)+'</p></section>';
}
