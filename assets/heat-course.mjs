const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function shuffle(items,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function selectQuestions(data,mode,slug,random=Math.random){
 const pool=data.questions.filter(q=>q.mode===mode&&(mode==='exam'||q.module===slug));
 if(mode==='exam')for(let n=1;n<=10;n++)if(pool.filter(q=>q.module===String(n).padStart(2,'0')).length!==5)throw Error('Incomplete assessment blueprint');
 return shuffle(pool,random);
}
export function gradeQuestions(questions,answers,{passPercent=80,moduleMinimumPercent=60}={}){
 const modules={};let correct=0,answered=0;
 for(const q of questions){const valid=Number.isInteger(answers[q.id])&&answers[q.id]>=0&&answers[q.id]<q.options.length;const hit=valid&&answers[q.id]===q.answer;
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
  const a=raw.answers?.[id];if(Number.isInteger(a)&&a>=0&&a<q.options.length)answers[id]=a;
 }
 return {order:raw.order,options,answers,submitted:raw.submitted===true&&Object.keys(answers).length===questions.length};
}
const copy={
 zh:{title:'意识 · 经验 · 技能',lead:'为旅行、留学、差旅、海外生活和现场活动做好准备。学会看见变化，判断选择，采取行动，并帮助身边的人。',units:'技能单元',practice:'模块练习',exam:'综合测评',hours:'建议混合学习',hour:'小时',start:'开始学习',search:'搜索课程或技能，例如：接送、急救、失联',path:"按自己的进度学习",solo:'独自学习',soloText:'从课内订单、消息和示意图开始，跟随示范作出选择，再比较不同做法。',group:"随时暂停与继续",groupText:"按自己的时间学习；情境选择和练习记录保存在当前浏览器，可随时回来继续。",instructor:"按反馈复习",instructorText:"查看每个选择的讲解，返回相关方法，再尝试新的情境。",programme:"自定进度学习与自测",programmeText:"十个主题模块与一个综合案例均可独立学习。你可以顺序学习，也可以选择当前需要的主题；案例、讲解、练习与反馈均在课内提供。",assessmentText:"综合自测共50题：总分达到80%，每个模块至少3/5题正确。根据反馈选择需要复习的内容。",directory:'课程目录',scenario:'从这个场景开始',outcomes:'方法讲解',method:'方法与动作',example:'结合一个例子来看',reason:'判断依据',card:'随身参考',cardHelp:'可按需要留下参考记录，供以后使用。练习时使用虚构信息，记录保存在当前浏览器。',print:'打印本课材料',question:'题',submit:'提交并查看反馈',retake:'重新练习',retryExam:'重新测评',review:'只看需要复习的题',all:'查看全部题',answered:'已作答',missing:'请先完成所有题目。已定位第一道未答题。',correct:'判断正确',incorrect:'需要复习',your:'你的选择',recommended:'参考选择',learn:'回到对应技能',result:'知识测评结果',practiceResult:'练习反馈',passed:'知识测评达标',revise:'按反馈复习后再测',skillNote:"可以随时返回对应方法，查看讲解后重新自测。",saved:'已保存在当前浏览器',notSaved:'浏览器未允许保存；本次仍可学习、答题和打印。',empty:'没有匹配的课程',sources:'延伸阅读与教学依据',sourceNote:'课程情境与练习为RAVEN原创。外部指引用于核对相关主题，课程按当地应急联系方式和个人情况应用。',version:'课程版本',continue:'进入模块',questionsIntro:'按题目给出的条件选择。选定后点击“查看本题讲解”，理解依据后可以重新选择；完成全部题目后查看本轮汇总。',examIntro:'50道独立综合题，每个主题5题。完成全部题目后查看反馈；结果用于知识自测。',back:'返回学习内容',next:'下一模块',previous:'上一模块',module:'模块',correctCount:'正确',weak:'重点复习模块',complete:"已完成本轮自测，可查看反馈或继续学习。",note:'练习记录',overall:'总分',remaining:'待完成',practicalTitle:"综合案例与自测"},
 en:{title:'Awareness. Experience. Skills.',lead:'Prepare for travel, study, business trips, living abroad and field activities. Notice change, judge your options, act and help the people with you.',units:'skill units',practice:'practice questions',exam:'assessment',hours:'suggested blended learning',hour:'hours',start:'Start learning',search:'Search skills: pickup, first aid, lost contact',path:"Learn at your own pace",solo:'Learn independently',soloText:'Start with supplied bookings, messages and layouts. Follow a demonstration, choose an action and compare approaches.',group:"Pause and resume",groupText:"Study on your own schedule. Case choices and practice records stay in this browser so you can return and continue.",instructor:"Review with feedback",instructorText:"Review explanations for your choices, revisit the relevant method and try another situation.",programme:"Self-paced learning and self-checks",programmeText:"Ten topic modules and an integrated case can be studied independently. Follow the sequence or select a topic you need; cases, explanations, practice and feedback are supplied within the course.",assessmentText:"The 50-question self-check uses 80% overall and at least 3/5 per module. Use the feedback to choose what to review.",directory:'Course directory',scenario:'Start with this situation',outcomes:'Methods explained',method:'Method and actions',example:'A worked explanation',reason:'Why this works',card:'Personal quick reference',cardHelp:'Optionally keep reference notes for later use. Use fictional details during practice; notes stay in this browser.',print:'Print lesson materials',question:'questions',submit:'Submit and review',retake:'Practise again',retryExam:'Retake assessment',review:'Show questions to revisit',all:'Show all questions',answered:'answered',missing:'Answer every question first. The first unanswered question is highlighted.',correct:'Correct judgement',incorrect:'Revisit this skill',your:'Your choice',recommended:'Reference choice',learn:'Return to the skill',result:'Knowledge assessment result',practiceResult:'Practice feedback',passed:'Knowledge threshold met',revise:'Review the feedback and try again',skillNote:"Return to the relevant methods and repeat the self-check after reviewing.",saved:'Saved in this browser',notSaved:'Browser storage is unavailable; learning, assessment and printing still work.',empty:'No matching modules',sources:'Further reading and teaching references',sourceNote:'Scenarios and exercises are original RAVEN material. External guidance informs relevant topics; apply local emergency contacts and individual circumstances.',version:'Course version',continue:'Open module',questionsIntro:'Choose using the stated conditions, then open the explanation for that question. You may reconsider your choice. Complete all questions to see a summary of this practice round.',examIntro:'50 independent transfer questions, five per topic. Complete all questions before reviewing feedback. Results are a knowledge self-check.',back:'Back to learning',next:'Next module',previous:'Previous module',module:'Module',correctCount:'correct',weak:'Priority review modules',complete:"This self-check is complete. Review feedback or continue learning.",note:'Practice notes',overall:'Overall',remaining:'remaining',practicalTitle:"Integrated case and self-check"}
};
const url=(lang,slug='',view='')=>'/training/'+lang+'/'+(slug?slug+'/':'')+(view?'?view='+view:'');
const anchor=id=>'skill-'+id.replace('.','-');
const link=(href,label,klass='')=>'<a class="'+klass+'" href="'+esc(href)+'">'+esc(label)+'</a>';
function sources(data,t){return '<details class="heat-sources"><summary>'+t.sources+'</summary><p>'+t.sourceNote+'</p><ul>'+data.sources.map(s=>'<li>'+link(s.url,s.title)+'</li>').join('')+'</ul></details>'}
function nav(data,lang,slug,t){const i=data.modules.findIndex(m=>m.slug===slug);return '<nav class="course-next">'+link(i>0?url(lang,data.modules[i-1].slug):url(lang),'← '+(i>0?t.previous:t.directory))+link(i<data.modules.length-1?url(lang,data.modules[i+1].slug):url(lang),(i<data.modules.length-1?t.next:t.directory)+' →')+'</nav>'}
export function renderHeat({data,lang,slug='',view='',richBody}){
 const t=copy[lang],z=lang==='zh';
 if(!slug)return '<section class="heat-shell shell" data-heat-page="overview"><header class="heat-hero"><div class="over">RAVEN / HEAT / PREPARED FOR THE UNPREDICTABLE</div><h1>'+t.title+'</h1><p>'+t.lead+'</p><div class="btns">'+link(url(lang,'01'),t.start+' ↗','btn red')+link(url(lang,'11','exam'),(z?'50题综合测评':'50-question assessment'),'btn')+'</div><ol class="heat-learning-route"><li>'+ (z?'查看情境与材料':'Explore the situation')+'</li><li>'+(z?'跟随示范作判断':'Follow a demonstration')+'</li><li>'+(z?'比较做法与结果':'Compare choices and outcomes')+'</li></ol></header><section class="heat-paths" aria-label="'+t.path+'">'+[['solo','soloText'],['group','groupText'],['instructor','instructorText']].map(([a,b])=>'<article><h2>'+t[a]+'</h2><p>'+t[b]+'</p></article>').join('')+'</section><div class="heat-course-tools"><label for="heat-search">'+t.directory+'</label><input id="heat-search" type="search" placeholder="'+t.search+'"></div><div class="heat-module-grid">'+data.modules.map(m=>'<a class="heat-module" data-heat-search="'+esc([m.title,...(m.lessons||[]).map(l=>l.title)].join(' ').toLowerCase())+'" href="'+url(lang,m.slug)+'"><span class="over">'+m.slug+' / HEAT</span><h2>'+esc(m.title.replace(/^\d+\s*\|\s*/,''))+'</h2><p>'+esc(m.scenario||t.practicalTitle)+'</p><small>'+esc(m.slug==='11'?(z?'连续情境 / 选择反馈 / 综合自测':'Evolving scenes / choice feedback / self-check'):(m.guided?(z?'连续情境 / 材料 / 逐项反馈':'Evolving scenes / materials / feedback'):(z?'主题讲解 / 模块练习':'Topic explanations / practice')))+'</small><b>'+t.continue+' ↗</b></a>').join('')+'</div><p id="heat-empty" hidden>'+t.empty+'</p><section class="heat-programme"><h2>'+t.programme+'</h2><p>'+t.programmeText+'</p><p>'+t.assessmentText+'</p></section>'+sources(data,t)+'<p class="heat-version">'+t.version+' '+esc(data.version)+'</p></section>';
 const m=data.modules.find(x=>x.slug===slug);if(!m)return '<section class="shell sec"><h1>404</h1>'+link(url(lang),t.directory)+'</section>';
 const quiz=(view==='practice'&&slug!=='11')||(view==='exam'&&slug==='11');
 const heading='<header class="heat-detail-head"><div class="over">RAVEN / HEAT / '+t.module+' '+m.slug+'</div><h1>'+esc(m.title.replace(/^\d+\s*\|\s*/,''))+'</h1><div class="heat-actions">'+link(url(lang),t.directory)+link(url(lang,slug),t.back)+(slug!=='11'?link(url(lang,slug,'practice'),z?'15题模块练习':'15-question practice'):link(url(lang,slug,'exam'),z?'50题综合测评':'50-question assessment'))+'<button type="button" id="heat-print">'+t.print+'</button></div></header>';
 if(quiz)return '<section class="heat-shell shell" data-heat-page="quiz">'+heading+'<p>'+t[view==='exam'?'examIntro':'questionsIntro']+'</p><div id="heat-quiz" data-mode="'+view+'"></div><p id="heat-storage" role="status"></p></section>';
 const lessons=(m.lessons||[]).map((l,i)=>'<details class="heat-lesson" id="'+anchor(l.id)+'"'+(i===0?' open':'')+'><summary><span>'+esc(l.id)+'</span><h2>'+esc(l.title)+'</h2></summary><div class="heat-lesson-body">'+paragraphs(l.text)+(l.workedExample?'<aside class="heat-example"><h3>'+t.example+'</h3><p>'+esc(l.workedExample.situation)+'</p><p><strong>'+esc(l.workedExample.action)+'</strong></p><p class="heat-reason">'+esc(l.workedExample.reason)+'</p></aside>':'')+'</div></details>').join('');
 const card=m.fieldCard?'<section class="heat-action-card"><h2>'+t.card+'</h2><p>'+t.cardHelp+'</p>'+m.fieldCard.map((f,i)=>'<label class="heat-label" for="heat-card-'+i+'">'+esc(f)+'</label><textarea id="heat-card-'+i+'" data-heat-note="card-'+slug+'-'+i+'" rows="2" maxlength="1500"></textarea>').join('')+'</section>':'';
 const content=renderFoundation(m.foundation,lang)+(m.lessons?(m.guided?renderGuided(m.guided,lang,slug):'')+(m.guided?'':'<section class="heat-scenario"><h2>'+t.scenario+'</h2><p>'+esc(m.scenario)+'</p></section>')+'<h2>'+t.outcomes+'</h2><ol class="heat-toc">'+m.lessons.map(l=>'<li>'+link('#'+anchor(l.id),l.title)+'</li>').join('')+'</ol>'+lessons+renderActivity(m.activity,lang,slug)+'<details class="heat-personal"><summary>'+(z?'个人参考记录（可选）':'Personal reference notes (optional)')+'</summary>'+card+'</details>':(m.guided?renderGuided(m.guided,lang,slug):'')+renderActivity(m.activity,lang,slug)+richBody(m.body));
 return '<section class="heat-shell shell" data-heat-page="module">'+heading+'<div class="article-content heat-learning">'+content+'<p id="heat-storage" role="status"></p>'+nav(data,lang,slug,t)+'</div>'+sources(data,t)+'</section>';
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
 root.querySelectorAll('.heat-toc a').forEach(a=>a.addEventListener('click',()=>reveal(new URL(a.href).hash)));
 reveal(location.hash);status();
 const guided=data.modules.find(m=>m.slug===slug)?.guided;
 if(guided&&root.querySelector('#heat-guided'))initGuided({guided,lang,root,get,set,moduleId:slug});
 const activity=data.modules.find(m=>m.slug===slug)?.activity;
 if(activity&&root.querySelector('#heat-activity'))initActivity({activity,lang,root,get,set,moduleId:slug});
 const host=root.querySelector('#heat-quiz');if(!host)return;
 const mode=host.dataset.mode,key='attempt:'+(data.questionBankVersion||data.version)+':'+mode+':'+(mode==='exam'?'all':slug);
 const pool=selectQuestions(data,mode,slug),byId=new Map(pool.map(q=>[q.id,q]));
 const fresh=()=>({order:shuffle(pool.map(q=>q.id)),options:Object.fromEntries(pool.map(q=>[q.id,shuffle(q.options.map((_,i)=>i))])),answers:{},submitted:false});
 let attempt=restoreAttempt(get(key),pool)||fresh(),onlyWrong=false;
 const revealed=new Set();
 function draw(){
  const result=gradeQuestions(pool,attempt.answers,data.programme);
  host.innerHTML=(attempt.submitted?'<section class="heat-result" tabindex="-1" id="heat-result"><div class="over">'+(mode==='exam'?t.result:t.practiceResult)+'</div><h2>'+result.percent+'% <small>'+result.correct+' / '+result.total+'</small></h2><p>'+(mode==='exam'?(result.passed?t.passed:t.revise):t.practiceResult)+'</p><p>'+t.skillNote+'</p><div class="heat-score-grid">'+Object.entries(result.modules).sort().map(([id,m])=>'<div><span>'+t.module+' '+id+'</span><strong>'+m.correct+'/'+m.total+'</strong></div>').join('')+'</div>'+(result.gaps.length?'<p>'+t.weak+'：'+result.gaps.join(', ')+'</p>':'')+'<div class="heat-actions"><button id="heat-retake" type="button">'+(mode==='exam'?t.retryExam:t.retake)+'</button><button id="heat-review" type="button">'+(onlyWrong?t.all:t.review)+'</button></div></section>':'<p id="heat-answer-count" role="status">'+result.answered+' / '+result.total+' '+t.answered+'</p>')+
  '<form id="heat-question-form" novalidate>'+attempt.order.map((id,i)=>{const q=byId.get(id),a=attempt.answers[id],correct=a===q.answer,hide=onlyWrong&&correct;
   return '<fieldset class="heat-question" id="question-'+id+'"'+(hide?' hidden':'')+'><legend><span>'+String(i+1).padStart(2,'0')+' / '+pool.length+' · '+t.module+' '+q.module+'</span>'+esc(q.prompt).replace(/\n/g,'<br>')+'</legend><div class="heat-options">'+attempt.options[id].map((option,j)=>'<label class="heat-option'+(attempt.submitted&&option===q.answer?' is-correct':'')+(attempt.submitted&&option===a&&!correct?' is-wrong':'')+'"><input type="radio" name="q-'+id+'" value="'+option+'"'+(a===option?' checked':'')+(attempt.submitted?' disabled':'')+'><span><b>'+String.fromCharCode(65+j)+'.</b> '+esc(q.options[option])+'</span></label>').join('')+'</div>'+(!attempt.submitted&&mode==='practice'?'<button class="heat-explain" type="button" data-heat-explain="'+esc(id)+'">'+(lang==='zh'?'查看本题讲解':'Explain this question')+'</button>':'')+((attempt.submitted||revealed.has(id))?'<div class="heat-feedback" tabindex="-1" id="feedback-'+esc(id)+'"><strong>'+(correct?t.correct:t.incorrect)+'</strong><p>'+t.your+'：'+esc(q.options[a])+'</p>'+(!correct?'<p>'+t.recommended+'：'+esc(q.options[q.answer])+'</p>':'')+'<p>'+esc(q.feedback?.[a]||q.explanation)+'</p>'+link(url(lang,q.module)+'#'+anchor(q.lessonId),t.learn+' '+q.lessonId)+'</div>':'')+'</fieldset>';
  }).join('')+'<p id="heat-quiz-error" role="alert"></p>'+(!attempt.submitted?'<button class="btn red" type="submit" id="heat-submit">'+t.submit+'</button>':'')+'</form>';
  host.querySelector('#heat-question-form').addEventListener('change',e=>{if(attempt.submitted||!e.target.matches('input[type=radio]'))return;const id=e.target.name.slice(2),value=Number(e.target.value);if(!byId.has(id))return;attempt.answers[id]=value;set(key,attempt);host.querySelector('#heat-answer-count').textContent=Object.keys(attempt.answers).length+' / '+pool.length+' '+t.answered;host.querySelector('#heat-quiz-error').textContent='';if(revealed.has(id)){revealed.delete(id);draw();host.querySelector('#question-'+id+' input[value="'+value+'"]').focus()}});
  host.querySelectorAll('[data-heat-explain]').forEach(button=>button.addEventListener('click',()=>{
   const id=button.dataset.heatExplain;
   if(!Number.isInteger(attempt.answers[id])){host.querySelector('#heat-quiz-error').textContent=lang==='zh'?'请先为这道题选择一个做法。':'Choose an action for this question first.';host.querySelector('#question-'+id+' input').focus();return}
   revealed.add(id);draw();host.querySelector('#feedback-'+id).focus();
  }));
  host.querySelector('#heat-question-form').addEventListener('submit',e=>{e.preventDefault();if(attempt.submitted)return;const missing=attempt.order.find(id=>!Number.isInteger(attempt.answers[id]));if(missing){host.querySelector('#heat-quiz-error').textContent=t.missing;const field=host.querySelector('#question-'+missing);field.scrollIntoView({block:'center'});field.querySelector('input').focus();return}attempt.submitted=true;set(key,attempt);draw();host.querySelector('#heat-result').focus();host.querySelector('#heat-result').scrollIntoView({block:'start'})});
  host.querySelector('#heat-retake')?.addEventListener('click',()=>{attempt=fresh();onlyWrong=false;revealed.clear();set(key,attempt);draw();host.querySelector('input')?.focus()});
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
