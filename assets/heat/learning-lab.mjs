const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function validAnswer(q,a){if(q.type==='multi')return Array.isArray(a)&&a.length>0&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length);if(q.type==='order')return Array.isArray(a)&&a.length===q.options.length&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length);return Number.isInteger(a)&&a>=0&&a<q.options.length}
export function rightAnswer(q,a){if(!validAnswer(q,a))return false;if(q.type==='multi')return a.length===q.answer.length&&a.every(i=>q.answer.includes(i));if(q.type==='order')return a.every((v,i)=>v===q.answer[i]);return a===q.answer}
export const answerText=(q,a)=>Array.isArray(a)?a.map(i=>q.options[i]).filter(Boolean).join(q.type==='order'?' → ':' / '):(q.options[a]||'—');
export function answerControls(q,a,{name,prefix,disabled=false,order=null,lang='zh'}={}){
 const ids=order||q.options.map((_,i)=>i),dis=disabled?' disabled':'';
 if(q.type==='order')return '<div class="heat-order">'+q.options.map((_,rank)=>'<label>'+esc((lang==='zh'?'第 ':'Step ')+(rank+1)+(lang==='zh'?' 步':''))+'<select data-rank="'+rank+'" name="'+esc(name)+'"'+dis+'><option value="">'+(lang==='zh'?'选择动作':'Choose an action')+'</option>'+ids.map(i=>'<option value="'+i+'"'+(a?.[rank]===i?' selected':'')+'>'+esc(q.options[i])+'</option>').join('')+'</select></label>').join('')+'</div>';
 return '<div class="heat-options">'+ids.map((i,j)=>'<label class="heat-option"><input type="'+(q.type==='multi'?'checkbox':'radio')+'" name="'+esc(name)+'" value="'+i+'"'+((q.type==='multi'?a?.includes?.(i):a===i)?' checked':'')+dis+'><span><b>'+String.fromCharCode(65+j)+'.</b> '+esc(q.options[i])+'</span></label>').join('')+'</div>';
}
export function readAnswer(field,q){if(q.type==='order')return [...field.querySelectorAll('select[data-rank]')].map(el=>el.value===''?null:Number(el.value));if(q.type==='multi')return [...field.querySelectorAll('input:checked')].map(el=>Number(el.value));const el=field.querySelector('input:checked');return el?Number(el.value):null}
const text=(x,y,s,size=20)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="#edf2f4" text-anchor="middle">'+esc(s)+'</text>';
const box=(x,y,w,h,fill='#29404b')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" fill="'+fill+'" stroke="#adbec8" stroke-width="2"/>';
function person(x,y){return '<g transform="translate('+x+' '+y+')" stroke="#e8c58c" fill="none" stroke-width="6" stroke-linecap="round"><circle cy="-35" r="12" fill="#e8c58c"/><path d="M0-20v40m0-28-24 16m24-16 24 16M0 20-18 47M0 20l18 27"/></g>'}
export function labDiagram(a,slug,lang){
 const l=a.labels,z=lang==='zh';let art='';
 if(a.kind==='plan'){
 art='<rect x="55" y="60" width="650" height="290" fill="#1e3039"/><path d="M55 145V60H705V145M705 195V350H55V195M355 60v100m0 85v105" fill="none" stroke="#adbec8" stroke-width="7"/><path d="M55 145l45 35M705 145l-45 35" stroke="#adbec8" stroke-width="3"/>'+box(70,235,200,55)+person(slug==='03'?430:250,180);
 if(slug==='07'){art+=text(180,105,l[1],19)+text(565,105,l[0],19)+text(170,270,l[2],17)+text(555,320,l[3],17)+'<circle cx="590" cy="150" r="18" fill="#d9b98d"/>';}
 else {art+=text(205,105,l[0],19)+text(550,105,l[1],19)+text(170,270,l[2],17)+text(485,330,l[3],17);}
 if(slug==='03')art+='<g fill="#a9bac5">'+[0,1,2].map(i=>'<rect x="'+(110+i*34)+'" y="135" width="27" height="33"/><circle cx="'+(115+i*34)+'" cy="173" r="4"/><circle cx="'+(131+i*34)+'" cy="173" r="4"/>').join('')+'</g>';
 if(slug==='06')art+='<path d="M100 155q15-35 30 0t30 0t30 0" fill="none" stroke="#a9bac5" stroke-width="8"/>';
 }else if(a.kind==='road'){
 art=box(20,50,720,125,'#303d45')+'<path d="M50 110h660" stroke="#d8dfdf" stroke-width="3" stroke-dasharray="40 20"/>'+text(380,80,l[0],20)+box(270,195,220,70)+'<rect x="280" y="182" width="42" height="13" rx="4" fill="#afc6d1"/><rect x="438" y="182" width="42" height="13" rx="4" fill="#afc6d1"/><rect x="280" y="265" width="42" height="13" rx="4" fill="#afc6d1"/><rect x="438" y="265" width="42" height="13" rx="4" fill="#afc6d1"/>'+text(380,235,l[1],19)+'<path d="M60 310h640" stroke="#adbec8" stroke-width="12"/>'+text(380,290,l[2],20)+text(380,365,l[3],20);
 }else if(a.kind==='bag'){
 art=box(60,65,290,280)+box(410,65,290,280)+'<path d="M140 65v-25h120v25M490 65v-25h120v25" fill="none" stroke="#adbec8" stroke-width="5"/>'+box(95,130,220,60)+box(95,230,220,60)+text(205,165,l[0],17)+text(205,265,l[1],17)+text(555,165,l[2],17)+text(555,265,l[3],17);
 }else if(a.kind==='timeline'){
 art='<path d="M65 210h630" stroke="#adbec8" stroke-width="4"/>'+l.map((v,i)=>'<circle cx="'+(90+i*195)+'" cy="210" r="12" fill="#e8c58c"/>'+text(90+i*195,i%2?270:160,v,17)).join('');
 }else if(a.kind==='care'){
 art=person(115,235)+person(380,235)+person(630,235)+text(115,140,l[0],17)+text(380,140,l[1],17)+text(630,140,l[2],17)+box(75,325,610,50)+text(380,357,l[3],19)+'<path d="M175 230h135m135 0h120" stroke="#adbec8" stroke-width="3" stroke-dasharray="8 8"/>';
 }else{
 art=l.map((v,i)=>box(45+(i%2)*365,60+Math.floor(i/2)*150,340,120)+text(215+(i%2)*365,125+Math.floor(i/2)*150,v,18)).join('');
 }
 return '<figure class="heat-lab-figure"><svg viewBox="0 0 760 410" role="img" aria-labelledby="lab-diagram-title-'+slug+' lab-diagram-desc-'+slug+'"><title id="lab-diagram-title-'+slug+'">'+esc(a.title)+'</title><desc id="lab-diagram-desc-'+slug+'">'+esc(a.context)+'</desc><rect width="760" height="410" rx="12" fill="#12232d"/>'+art+'</svg><figcaption>'+esc(z?'示意图与下方记录共同提供本题条件；位置关系不按比例。':'Use the diagram together with the records below. Positions are schematic, not to scale.')+'</figcaption></figure>';
}
export function renderLab(a,slug,lang){if(!a)return '';const z=lang==='zh';return '<section class="heat-lab" id="heat-independent" aria-labelledby="heat-lab-title"><p class="over">'+(z?'独立任务 · 先作答，再看示范':'INDEPENDENT TASK · ANSWER BEFORE THE DEMONSTRATION')+'</p><h2 id="heat-lab-title">'+esc(a.title)+'</h2><p>'+esc(a.goal)+'</p>'+labDiagram(a,slug,lang)+'<p class="heat-lab-record">'+esc(a.context)+'</p><div id="heat-lab-work"></div></section>'}
export function initLab({a,slug,lang,root,get,set,version}){
 const host=root.querySelector('#heat-lab-work');if(!host||!a)return;const z=lang==='zh',key='lab:'+version+':'+slug;let raw=get(key),index=Number.isInteger(raw?.index)?Math.max(0,Math.min(a.tasks.length-1,raw.index)):0,answers={},checked={};
 for(let i=0;i<a.tasks.length;i++)if(validAnswer(a.tasks[i],raw?.answers?.[i])||(a.tasks[i].type==='order'&&Array.isArray(raw?.answers?.[i])&&raw.answers[i].length===a.tasks[i].options.length&&raw.answers[i].every(n=>n===null||(Number.isInteger(n)&&n>=0&&n<a.tasks[i].options.length)))){answers[i]=raw.answers[i];checked[i]=raw.checked?.[i]===true&&validAnswer(a.tasks[i],answers[i])}
 const save=()=>{set(key,{index,answers,checked});set('last-position',{slug,section:'heat-independent'})};
 function draw(){const q=a.tasks[index],answer=answers[index],done=checked[index],correct=rightAnswer(q,answer);
 host.innerHTML='<nav class="heat-lab-nav" aria-label="'+(z?'任务步骤':'Task steps')+'">'+a.tasks.map((_,i)=>'<button type="button" data-lab-step="'+i+'"'+(i===index?' aria-current="step"':'')+'>'+String(i+1)+' / '+(z?['观察与依据','动作与顺序','条件改变'][i]:['Observe','Act','Adapt'][i])+'</button>').join('')+'</nav><form id="heat-lab-form" novalidate><h3 tabindex="-1" id="heat-lab-focus">'+esc(q.prompt)+'</h3>'+(q.change?'<p class="heat-lab-change">'+esc(q.change)+'</p>':'')+'<p>'+(q.type==='multi'?(z?'可选多项，选出所有符合题设的内容。':'Select all options supported by the scenario.'):q.type==='order'?(z?'每个动作使用一次；按顺序选择。':'Use each action once, in order.'):(z?'选择最符合当前条件的一项。':'Choose the option best supported by the current conditions.'))+'</p>'+answerControls(q,answer,{name:'lab-answer',lang})+'<p id="heat-lab-error" role="alert"></p><button type="submit">'+(z?'检查我的判断':'Check my judgement')+'</button></form>'+(done?'<div class="heat-lab-feedback" tabindex="-1" role="status"><h4>'+(correct?(z?'依据与选择相符':'Your choice fits the evidence'):(z?'对照材料，再检查这一步':'Recheck this step against the material'))+'</h4><p>'+esc(q.explanation)+'</p><p><strong>'+(z?'参考处理：':'Reference response: ')+'</strong>'+esc(answerText(q,q.answer))+'</p><details class="heat-lab-demo"><summary>'+(z?'展开完整示范':'Open the worked demonstration')+'</summary><p>'+esc(q.demonstration)+'</p></details></div>':'')+(done&&index<a.tasks.length-1?'<button type="button" data-lab-next>'+(z?'处理下一项变化 →':'Handle the next task →')+'</button>':'')+(done&&index===a.tasks.length-1?'<p class="heat-lab-end">'+(z?'本轮任务已到最后一步。返回检查有疑问的选择，或继续本模块讲解与练习。':'You have reached the final task. Revisit uncertain choices or continue with the module explanations and practice.')+'</p>':'')+'<button type="button" data-lab-reset>'+(z?'重做本模块独立任务':'Restart this independent task')+'</button>';
 host.querySelectorAll('[data-lab-step]').forEach(b=>b.addEventListener('click',()=>{index=Number(b.dataset.labStep);save();draw();host.querySelector('#heat-lab-focus').focus()}));
 host.querySelector('[data-lab-next]')?.addEventListener('click',()=>{index++;save();draw();host.querySelector('#heat-lab-focus').focus()});
 host.querySelector('[data-lab-reset]').addEventListener('click',()=>{index=0;answers={};checked={};save();draw()});
 host.querySelector('form').addEventListener('change',()=>{const value=readAnswer(host,q);answers[index]=value;checked[index]=false;save();host.querySelector('.heat-lab-feedback')?.remove();host.querySelector('[data-lab-next]')?.remove();host.querySelector('.heat-lab-end')?.remove();host.querySelector('#heat-lab-error').textContent=''});
 host.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const value=readAnswer(host,q);if(!validAnswer(q,value)){host.querySelector('#heat-lab-error').textContent=z?'请完成选择；排序时每个动作只用一次。':'Complete your choices; use every action exactly once in a sequence.';return}answers[index]=value;checked[index]=true;save();draw();host.querySelector('.heat-lab-feedback').focus()});
 }
 draw();
}
export function renderLearningPlan(m,lang){const z=lang==='zh';return '<section class="heat-learning-plan"><h2>'+(z?'这一模块，你会完成什么':'What you will be able to do')+'</h2><ul>'+m.learningGoals.map(g=>'<li>'+esc(g)+'</li>').join('')+'</ul><nav aria-label="'+(z?'学习顺序':'Learning sequence')+'"><a href="#heat-foundation-heading">1 · '+(z?'弄懂概念':'Understand')+'</a><a href="#heat-guided">2 · '+(z?'看完整示范':'Worked example')+'</a><a href="#heat-independent">3 · '+(z?'独立判断':'Apply independently')+'</a><a href="?view='+(m.slug==='11'?'exam':'practice')+'">4 · '+(z?'检验所学':'Check learning')+'</a></nav><p>'+(z?'可以分次完成。页面会记住你最近打开的模块与方法，任务选择保存在当前浏览器。':'You can work in separate visits. Your latest module and method, and task choices, are kept in this browser.')+'</p></section>'}

export function renderOperations(steps,lang){if(!steps)return '';return '<section class="heat-operation-strip" aria-label="'+(lang==='zh'?'操作分解':'Action breakdown')+'">'+steps.map((s,i)=>{
 let a='';const k=s.kind;
 if(k.startsWith('road')){a=box(15,20,250,50,'#34434b')+'<path d="M25 45h230" stroke="#fff" stroke-dasharray="18 10"/>'+box(80,88,110,40)+'<path d="M20 155h240" stroke="#a5beca" stroke-width="6"/>';
 if(k==='roadcheck')a+='<path d="M200 100l35-30m-35 30 35 35" stroke="#e7bc80" stroke-width="4"/>';
 if(k==='roadexit')a+='<path d="M140 130v65h70m-10-8 10 8-10 8" fill="none" stroke="#e7bc80" stroke-width="4"/>';
 if(k==='roadhelp')a+=box(205,175,35,50)+text(225,207,'SOS',10);
 }else if(k.startsWith('crowd')){
 a=[55,140,225].map((x,j)=>person(x,95+(j%2)*10)).join('');
 if(k==='crowdspace')a+='<path d="M40 195h195m-15-10 15 10-15 10" fill="none" stroke="#e7bc80" stroke-width="5"/>';
 if(k==='crowdstance')a+='<path d="M115 95l10-24 15 14 15-14 10 24" fill="none" stroke="#fff" stroke-width="8"/><ellipse cx="140" cy="91" rx="35" ry="27" fill="none" stroke="#a7c8d8" stroke-dasharray="5 5"/>';
 if(k==='crowdbag')a+=box(175,180,45,35)+'<path d="m168 175 60 45m0-45-60 45" stroke="#e7bc80" stroke-width="5"/>';
 }else{
 a='<path d="M35 165h195" stroke="#cba887" stroke-width="34" stroke-linecap="round"/>'+box(115,142,55,46,'#f2efe3');
 if(k==='dressing')a+='<path d="M140 55v65m-10-12 10 12 10-12" stroke="#e7bc80" stroke-width="5" fill="none"/>';
 if(k==='pressure')a+='<path d="M142 55v65m-12-15 12 15 12-15" stroke="#e7bc80" stroke-width="5" fill="none"/>'+box(103,125,80,20,'#81b8d3');
 if(k==='carecall')a+=box(210,55,40,60)+text(230,91,'SOS',12)+'<path d="M135 65v60" stroke="#e7bc80" stroke-width="5"/>';
 }
 return '<article><h4>'+String(i+1)+' · '+esc(s.title)+'</h4><svg viewBox="0 0 280 240" role="img" aria-label="'+esc(s.title+' — '+s.text)+'"><rect width="280" height="240" rx="8" fill="#12232d"/>'+a+'</svg><p>'+esc(s.text)+'</p></article>';
 }).join('')+'</section>'}
