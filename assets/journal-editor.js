const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const style=`
#raven-editor-launch{position:fixed;right:18px;bottom:88px;z-index:9000;padding:11px 18px;border:1px solid #b93a3a;border-radius:8px;background:#17191b;color:#fff;cursor:pointer;font:600 13px system-ui}
#raven-editor{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.83);display:grid;place-items:center;padding:15px}
#raven-editor[hidden],#raven-editor-launch[hidden]{display:none}
#raven-editor #re-auth[hidden]{display:none}#raven-editor #re-body{height:55vh;font:16px/1.75 system-ui}#raven-editor .re-preview :is(h1,h2,h3,p,li,td,th){color:#222;cursor:text}#raven-editor .re-panel{background:#131518;border:1px solid #555;border-radius:12px;color:#f1f1f1;width:min(1180px,100%);height:min(92vh,980px);display:flex;flex-direction:column;overflow:hidden;font:14px/1.5 system-ui}
#raven-editor .re-top{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #353535}
#raven-editor .re-content{padding:15px 18px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:12px}
#raven-editor label{font-weight:600;display:block;margin-bottom:5px}
#raven-editor input,#raven-editor textarea{width:100%;box-sizing:border-box;color:#fff;background:#22262a;border:1px solid #666;border-radius:6px;padding:10px;font:14px/1.5 system-ui}
#raven-editor input:focus,#raven-editor textarea:focus{outline:2px solid #c74747}
#raven-editor textarea{min-height:320px;resize:vertical;font:13px/1.6 ui-monospace,Consolas,monospace}
#raven-editor button{border:1px solid #777;background:#292d31;color:white;border-radius:6px;padding:9px 13px;cursor:pointer}
#raven-editor button.re-primary{background:#a53131;border-color:#a53131}
#raven-editor button:disabled{opacity:.5;cursor:wait}
#raven-editor .re-actions{display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap;padding:12px 18px;border-top:1px solid #353535}
#raven-editor .re-columns{display:grid;grid-template-columns:1fr 1fr;gap:12px;min-height:350px}
#raven-editor .re-columns>div{min-width:0}
#raven-editor .re-preview{background:#fff;color:#222;padding:16px;overflow:auto;max-height:60vh;border-radius:6px;line-height:1.7}
#raven-editor .re-preview img{max-width:100%;height:auto}#raven-editor .re-preview table{display:block;overflow:auto}
#raven-editor .re-error{color:#ff8989;white-space:pre-wrap}#raven-editor .re-success{color:#8fe6ac}
#raven-editor .re-help{color:#bbb;font-size:12px}
@media(max-width:750px){#raven-editor .re-columns{grid-template-columns:1fr}#raven-editor .re-preview{max-height:320px}}
`;
export function initJournalEditor({lang,slug,record,richBody,onSaved}){
 if(!record||!slug)return;
 const zh=lang==='zh', api='/api/journal/';
 const t=(a,b)=>zh?a:b;
 const styleTag=document.createElement('style');styleTag.textContent=style;document.head.append(styleTag);
 const launch=document.createElement('button');launch.id='raven-editor-launch';launch.type='button';launch.textContent=t('编辑文章','Edit article');launch.hidden=true;document.body.append(launch);
 let busy=false,dirty=false;
 const key='raven:journal:v1:'+lang+':'+slug;
 const modal=document.createElement('div');modal.id='raven-editor';modal.hidden=true;
 modal.innerHTML=`<div class="re-panel" role="dialog" aria-modal="true" aria-labelledby="re-title">
  <div class="re-top"><button type="button" data-action="logout">${t("退出登录","Sign out")}</button><strong id="re-title">${t('RAVEN · 站长编辑模式','RAVEN · Owner editor')}</strong><button type="button" data-action="close" aria-label="Close">×</button></div>
  <div class="re-content">
   <div id="re-fields">
    <div><label for="re-heading">${t('文章标题','Article title')}</label><input id="re-heading" type="text"></div>
    <div class="re-columns">
     <div><label for="re-body">${t('文章正文（保留 Markdown、图片标记与表格）','Article source (Markdown, image markers and tables)')}</label><textarea id="re-body" spellcheck="false"></textarea></div>
     <div><label>${t('实时预览','Live preview')}</label><div class="re-preview" id="re-preview"></div></div>
    </div>
   </div>

  </div>
  <div class="re-actions"><div id="re-status" role="status" aria-live="polite" style="margin-right:auto;align-self:center"></div><button type="button" data-action="reset">${t('撤销全部修改','Reset edits')}</button><button type="button" data-action="close">${t('关闭','Close')}</button><button class="re-primary" type="button" data-action="publish" disabled>${t('发布','Publish')}</button></div>
 </div>`;
 document.body.append(modal);
 const q=id=>modal.querySelector('#'+id),status=(msg,ok=false)=>{const el=q('re-status');el.textContent=msg;el.className=ok?'re-success':'re-error'};
 const heading=q('re-heading'),body=q('re-body'),publish=modal.querySelector('[data-action="publish"]');
 const latest=()=>record;
 const save=()=>{
  try{
   if(dirty)localStorage.setItem(key,JSON.stringify({title:heading.value,body:body.value,base:signature()}));
   else localStorage.removeItem(key);
   status(dirty?t('草稿已存至此浏览器','Draft saved in this browser'):'',true);
  }catch{status(t('浏览器无法保存草稿，请复制备份','Storage unavailable. Copy your changes.'))}
 };
 function signature(){
  let n=2166136261;
  for(const c of record.title+'\n'+record.body)n=Math.imul(n^c.charCodeAt(0),16777619);
  return n>>>0;
 }
 const render=()=>{q('re-preview').innerHTML='<h1>'+esc(heading.value)+'</h1>'+richBody(body.value,latest()?.pdfPath||'');dirty=heading.value!==latest()?.title||body.value!==latest()?.body;publish.disabled=busy||!dirty||!heading.value.trim()||!body.value.trim()};
 function open(){
  if(!modal.hidden)return;
  modal.hidden=false;document.body.style.overflow='hidden';
  if(!dirty){
   heading.value=record.title;body.value=record.body;status('');
   try{
    const d=JSON.parse(localStorage.getItem(key));
    if(d&&typeof d.body==='string'&&typeof d.title==='string'){
     if(d.base===signature()){
      heading.value=d.title;body.value=d.body;status(t('已恢复本机草稿','Local draft restored'),true);
     }else{
      const a=document.createElement('a');a.download=slug+'-draft.txt';
      a.href=URL.createObjectURL(new Blob([d.title+'\n\n'+d.body],{type:'text/plain'}));
      a.textContent=t('原文有更新，编辑前请下载旧草稿','Article updated. Download previous draft before editing');
      q('re-status').append(a);
     }
    }
   }catch{}
  }
  render();body.focus();body.setSelectionRange(0,0);body.scrollTop=0;
 }
 function close(){if(busy)return;modal.hidden=true;document.body.style.overflow='';publish.textContent=t('发布','Publish')}
 const login=()=>location.assign(api+'login?return='+encodeURIComponent(location.pathname));
 const headers={'X-Raven-Editor':'1','Content-Type':'application/json'};
 const show=new URLSearchParams(location.search).get('edit')==='1';
 const session=async(activate=false)=>{
  try{
   const r=await fetch(api+'session',{cache:'no-store'});
   if(!r.ok)throw Error();
   launch.hidden=!(await r.json()).owner;
   if(activate){if(launch.hidden)login();else open()}
  }catch{if(activate)alert(t('登录服务暂不可用，请稍后重试。','Sign-in unavailable. Try again later.'))}
 };
 function activate(){session(true)}
 const footer=document.querySelector('footer')||document.body;
 const link=document.createElement('a');link.href=api+'login?return='+encodeURIComponent(location.pathname);
 link.textContent=t('站长登录','Owner sign in');link.style.cssText='font-size:12px;opacity:.72;white-space:nowrap';
 footer.append(link);
 link.onclick=e=>{e.preventDefault();activate()};
 session(show);
 launch.addEventListener('click',open);
 document.addEventListener('keydown',event=>{if(event.ctrlKey&&event.shiftKey&&event.key.toLowerCase()==='e'){event.preventDefault();activate()}if(event.key==='Escape'&&!modal.hidden)close()});

 for(const field of [heading,body])field.addEventListener('input',()=>{render();save()});
 modal.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}});
 q('re-preview').addEventListener('click',e=>{
  if(e.target.closest('a')){e.preventDefault();return}
  if(e.target.closest('h1')===q('re-preview').firstElementChild){heading.focus();return}
  const block=e.target.closest('p,li,td,th,h2,h3,h4,blockquote');
  const str=block?.textContent.trim();if(!str)return;
  const i=body.value.indexOf(str);
  if(i<0||body.value.lastIndexOf(str)!==i)return;
  body.focus();body.setSelectionRange(i,i+str.length);
  body.scrollTop=body.scrollHeight*i/body.value.length-body.clientHeight/3;
 });
 modal.addEventListener('click',async event=>{
  const action=event.target.closest('[data-action]')?.dataset.action;if(!action||busy)return;
  if(action==='logout'){
   try{const r=await fetch(api+'logout',{method:'POST',headers});if(!r.ok)throw Error();location.replace(location.pathname)}
   catch{status(t('退出失败，请重试','Sign out failed'))}return;
  }
  if(action==='close'){close();return}
  if(action==='reset'){if(confirm(t('清除本机草稿，恢复原文？','Discard draft and restore original?'))){heading.value=latest().title;body.value=latest().body;render();save()}return}
  if(action==='publish'){
   if(!dirty||publish.disabled)return;
   heading.readOnly=body.readOnly=true;
   busy=true;publish.disabled=true;status(t('正在核对原文并提交…','Checking and publishing…'));
   try{
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([record.title,record.body])));
    const base=btoa(String.fromCharCode(...new Uint8Array(digest)));
    const item={title:heading.value.trim(),body:body.value};
    const r=await fetch(api+'publish',{method:'POST',headers,body:JSON.stringify({lang,slug,base,...item})});
    if(r.status===401){save();login();return}
    if(r.status===409)throw Error(t('原文已有更新。请备份草稿后刷新核对。','Article changed. Back up edits before reloading.'));
    if(r.status===403)throw Error(t('当前账号没有发布权限。','Account lacks publishing access.'));
    if(!r.ok)throw Error(t('提交失败，请检查网络或稍后重试。','Submission failed. Try again later.')+' HTTP '+r.status);
    const data=await r.json();
    if(!data.commit&&!data.unchanged)throw Error(t('未收到提交确认','Missing commit confirmation'));
    heading.value=item.title;Object.assign(record,item);dirty=false;save();
    status(data.unchanged?t('内容未变化','No changes'):t('已提交，正在部署。','Submitted for deployment. ')+data.commit,true);
    onSaved?.(item);
   }catch(err){status(err.message)}
   finally{busy=false;heading.readOnly=body.readOnly=false;render()}
  }
 });
}
