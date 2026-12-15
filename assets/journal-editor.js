// RAVEN owner-only journal editor. Activation is explicit (?edit=1 or Ctrl+Shift+E).
// GitHub credentials remain in memory, never in a cookie, query parameter or storage.
const API='https://api.github.com/repos/Youlongbow/YoLong/contents/';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toBase64=value=>btoa(Array.from(new TextEncoder().encode(value),b=>String.fromCharCode(b)).join(''));
const fromBase64=value=>new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\\s/g,'')),c=>c.charCodeAt(0)));
const style=`
#raven-editor-launch{position:fixed;right:18px;bottom:18px;z-index:9000;padding:11px 18px;border:1px solid #b93a3a;border-radius:8px;background:#17191b;color:#fff;cursor:pointer;font:600 13px system-ui}
#raven-editor{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.83);display:grid;place-items:center;padding:15px}
#raven-editor[hidden],#raven-editor-launch[hidden]{display:none}
#raven-editor .re-panel{background:#131518;border:1px solid #555;border-radius:12px;color:#f1f1f1;width:min(1180px,100%);height:min(92vh,980px);display:flex;flex-direction:column;overflow:hidden;font:14px/1.5 system-ui}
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
async function api(path,token,options={}){
 const response=await fetch(API+path+(options.method?'':'?ref=main'),{
  ...options,headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(options.headers||{})},cache:'no-store'
 });
 const json=await response.json().catch(()=>({}));
 if(!response.ok)throw Error((json.message||'GitHub API error')+' (HTTP '+response.status+')');
 return json;
}
export function initJournalEditor({lang,slug,record,richBody,onSaved}){
 if(!record||!slug)return;
 const zh=lang==='zh', path='content/research-'+lang+'.json';
 const t=(a,b)=>zh?a:b;
 const styleTag=document.createElement('style');styleTag.textContent=style;document.head.append(styleTag);
 const launch=document.createElement('button');launch.id='raven-editor-launch';launch.type='button';launch.textContent=t('编辑文章','Edit article');launch.hidden=true;document.body.append(launch);
 let token='',sha='',catalog=null,busy=false,dirty=false;
 const modal=document.createElement('div');modal.id='raven-editor';modal.hidden=true;
 modal.innerHTML=`<div class="re-panel" role="dialog" aria-modal="true" aria-labelledby="re-title">
  <div class="re-top"><strong id="re-title">${t('RAVEN · 站长编辑模式','RAVEN · Owner editor')}</strong><button type="button" data-action="close" aria-label="Close">×</button></div>
  <div class="re-content">
   <p class="re-help">${t('管理员使用具有仓库 Contents 写入权限的 GitHub Fine-grained Token 授权。令牌仅保留在当前页面内存，刷新即清除。修改前会重新读取 main 的最新版本。','Use a fine-grained GitHub token with Contents read/write access. The token stays only in page memory and is cleared on reload. The latest main version is read before editing.')}</p>
   <div><label for="re-token">GitHub token</label><input id="re-token" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…"></div>
   <div><button type="button" data-action="connect">${t('验证权限并加载文章','Authorize and load article')}</button></div>
   <div id="re-fields" hidden>
    <div><label for="re-heading">${t('文章标题','Article title')}</label><input id="re-heading" type="text"></div>
    <div class="re-columns">
     <div><label for="re-body">${t('文章正文（保留 Markdown、图片标记与表格）','Article source (Markdown, image markers and tables)')}</label><textarea id="re-body" spellcheck="false"></textarea></div>
     <div><label>${t('实时预览','Live preview')}</label><div class="re-preview" id="re-preview"></div></div>
    </div>
   </div>
   <div id="re-status" role="status" aria-live="polite"></div>
  </div>
  <div class="re-actions"><button type="button" data-action="reset">${t('恢复加载版本','Reset edits')}</button><button type="button" data-action="close">${t('取消','Cancel')}</button><button class="re-primary" type="button" data-action="publish" disabled>${t('提交并部署','Commit and deploy')}</button></div>
 </div>`;
 document.body.append(modal);
 const q=id=>modal.querySelector('#'+id),status=(msg,ok=false)=>{const el=q('re-status');el.textContent=msg;el.className=ok?'re-success':'re-error'};
 const heading=q('re-heading'),body=q('re-body'),fields=q('re-fields'),tokenInput=q('re-token'),publish=modal.querySelector('[data-action="publish"]');
 const latest=()=>catalog?.articles?.find(x=>x.slug===slug);
 const render=()=>{q('re-preview').innerHTML='<h1>'+esc(heading.value)+'</h1>'+richBody(body.value,latest()?.pdfPath||'');dirty=heading.value!==latest()?.title||body.value!==latest()?.body;publish.disabled=busy||!dirty||!heading.value.trim()||!body.value.trim()};
 function open(){modal.hidden=false;document.body.style.overflow='hidden';tokenInput.focus()}
 function close(){if(dirty&&!confirm(t('修改尚未发布，确定关闭？','You have unpublished changes. Close?')))return;modal.hidden=true;document.body.style.overflow='';tokenInput.value='';token=''}
 function activate(){launch.hidden=false;open()}
 launch.addEventListener('click',open);
 document.addEventListener('keydown',event=>{if(event.ctrlKey&&event.shiftKey&&event.key.toLowerCase()==='e'){event.preventDefault();activate()}if(event.key==='Escape'&&!modal.hidden)close()});
 if(new URLSearchParams(location.search).get('edit')==='1')activate();
 heading.addEventListener('input',render);body.addEventListener('input',render);
 modal.addEventListener('click',async event=>{
  const action=event.target.closest('[data-action]')?.dataset.action;if(!action)return;
  if(action==='close'){close();return}
  if(action==='reset'){if(latest()){heading.value=latest().title;body.value=latest().body;render();status('')}return}
  if(action==='connect'){
   token=tokenInput.value.trim();if(!token){status(t('请提供 GitHub token','Enter a GitHub token'));return}
   try{
    status(t('正在加载仓库最新文章…','Loading latest content…'));
    const data=await api(encodeURI(path),token);
    catalog=JSON.parse(fromBase64(data.content));sha=data.sha;
    if(!latest())throw Error(t('仓库中没有找到本文','Article not found in repository'));
    heading.value=latest().title;body.value=latest().body;
    fields.hidden=false;render();status(t('已授权，可以开始编辑。','Authorized. Ready to edit.'),true);
    tokenInput.value='';
   }catch(err){token='';status(err.message)}
   return;
  }
  if(action==='publish'){
   if(busy||!dirty||!token)return;
   if(!confirm(t('将修改提交到 GitHub main 分支并触发 Cloudflare 发布，继续？','Commit changes to GitHub main and trigger Cloudflare deployment?')))return;
   busy=true;publish.disabled=true;status(t('正在检查版本并提交…','Checking the current version and committing…'));
   try{
    const remote=await api(encodeURI(path),token);
    if(remote.sha!==sha)throw Error(t('文章数据库已有新的提交。请刷新加载最新版本后重新编辑。','The content file changed on GitHub. Reload the latest version before publishing.'));
    const next=JSON.parse(fromBase64(remote.content));
    const item=next.articles.find(x=>x.slug===slug);
    if(!item)throw Error(t('文章记录已被移动','Article not found'));
    item.title=heading.value.trim();item.body=body.value;
    const updated=await api(encodeURI(path),token,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'content(journal): update '+slug+' via RAVEN owner editor',content:toBase64(JSON.stringify(next,null,2)+'\\n'),sha:remote.sha,branch:'main'})});
    catalog=next;sha=updated.content.sha;dirty=false;publish.disabled=true;
    status(t('已提交 GitHub，Cloudflare 部署已由提交触发。完成部署后刷新文章查看最新内容。','Committed to GitHub. Deployment is triggered by this commit. Refresh after deployment to view the update.')+' '+updated.commit.sha.slice(0,8),true);
    if(typeof onSaved==='function')onSaved({title:item.title,body:item.body});
   }catch(err){status(err.message)}
   finally{busy=false;render()}
  }
 });
}
