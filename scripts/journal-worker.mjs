// Only this endpoint runs before static assets. Never forward a general GitHub request.
const origin='https://www.ravenlong.com', prefix='/api/journal/', client='Iv23li4oQ1K73lcGhxeA';
const owner=358852136, repo='/repos/Youlongbow/YoLong', callback=origin+prefix+'callback';
const enc=new TextEncoder(), dec=new TextDecoder();
const base64=b=>btoa(Array.from(b,x=>String.fromCharCode(x)).join(''));
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const hash=s=>crypto.subtle.digest('SHA-256',enc.encode(s));
const cookie=(name,value,age)=>'__Host-raven-'+name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
function reply(status,data,location,cookies=[]){
 const headers=new Headers({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Type':'application/json'});
 if(location)headers.set('Location',location);
 for(const c of cookies)headers.append('Set-Cookie',c);
 return new Response(JSON.stringify(data),{status,headers});
}
async function github(token,path,body){
 const r=await fetch('https://api.github.com'+path,{method:body?'PUT':'GET',redirect:'manual',
 headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json','User-Agent':'Raven-Journal'},
 body:body?JSON.stringify(body):undefined});
 if(!r.ok)throw Object.assign(new Error(String(r.status)),{step:path==='/user'?'identity':path===repo?'repository':'content',upstream:r.status});
 return r.json();
}
async function authorize(token){
 const user=await github(token,'/user');
 if(user.id!==owner)throw Error('403');
 const project=await github(token,repo);
 if(project.owner?.id!==owner||project.full_name!=='Youlongbow/YoLong'||!project.permissions?.push)throw Error('403');
}
async function handle(req,env,url){
 const action=url.pathname.slice(prefix.length);
 if(url.origin!==origin)return reply(404,{});
 const post=req.method==='POST';
 if(post&&(req.headers.get('Origin')!==origin||req.headers.get('X-Raven-Editor')!=='1'))return reply(403,{});
 if(post&&action==='logout')return reply(200,{ok:true},null,[cookie('session','',0)]);
 const secret=env.RAVEN_OAUTH_SECRET;
 if(!secret)return reply(503,{error:'setup'});
 const key=await crypto.subtle.importKey('raw',await hash('journal-v1:'+secret),'AES-GCM',false,['encrypt','decrypt']);
 async function seal(kind,data,age){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(kind)},key,enc.encode(JSON.stringify({...data,exp:Date.now()+age*1000})));
  return cookie(kind,base64(iv)+'.'+base64(new Uint8Array(cipher)),age);
 }
 async function read(kind){
  try{
   const start='__Host-raven-'+kind+'=';
   const [iv,cipher]=req.headers.get('Cookie').split(/;\s*/).find(v=>v.startsWith(start)).slice(start.length).split('.');
   const data=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(kind)},key,bytes(cipher))));
   return data.exp>Date.now()?data:null;
  }catch{return null}
 }
 const q=url.searchParams;
 if(req.method==='GET'&&action==='login'){
  const target=q.get('return')||'';
  const back=/^\/journal\/(zh|en)\/[a-zA-Z0-9_-]+\/?$/.test(target)?target:'/journal/zh/';
  const state=crypto.randomUUID(),verifier=crypto.randomUUID()+crypto.randomUUID();
  const challenge=base64(new Uint8Array(await hash(verifier))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const params=new URLSearchParams({client_id:client,redirect_uri:callback,state,login:'Youlongbow',code_challenge:challenge,code_challenge_method:'S256'});
  return reply(302,{},'https://github.com/login/oauth/authorize?'+params,[await seal('flow',{state,back,verifier},600)]);
 }
 if(req.method==='GET'&&action==='callback'){
  const flow=await read('flow');
  if(!flow||flow.state!==q.get('state')||!q.get('code'))return reply(400,{error:'Restart login from the article.'});
  const r=await fetch('https://github.com/login/oauth/access_token',{method:'POST',redirect:'manual',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json','User-Agent':'Raven-Journal'},
   body:new URLSearchParams({client_id:client,client_secret:secret,code:q.get('code'),redirect_uri:callback,code_verifier:flow.verifier}).toString()}).catch(()=>null);
  if(!r)return reply(502,{error:'exchange connection'});
  if(!r.ok)return reply(502,{error:'oauth',upstream:r.status});
  const data=await r.json().catch(()=>({}));
  if(!data.access_token)return reply(401,{error:'Sign-in failed. Restart from the article.'});
  try{await authorize(data.access_token)}catch(e){return reply(e.message==='403'?403:502,{error:e.step||'identity check',upstream:e.upstream})}
  return reply(303,{},origin+flow.back+'?edit=1',[cookie('flow','',0),await seal('session',{token:data.access_token},Math.min(28500,data.expires_in||28500))]);
 }
 const session=await read('session');
 if(action==='session'&&req.method==='GET')return reply(200,{owner:!!session});
 if(!session)return reply(401,{});
 if(!post||action!=='publish')return reply(404,{});
 if(!req.headers.get('Content-Type')?.startsWith('application/json')||Number(req.headers.get('Content-Length'))>1500000)return reply(400,{});
 const {lang,slug,title,body,base}=await req.json();
 if(!['zh','en'].includes(lang)||![slug,title,body,base].every(s=>typeof s==='string'&&s.trim())||title.length>600||body.length>500000)return reply(400,{});
 const path=repo+'/contents/content/research-'+lang+'.json';
 const {token}=session;
 await authorize(token);
 const remote=await github(token,path+'?ref=main');
 const next=JSON.parse(dec.decode(bytes(remote.content)));
 const item=next.articles.find(a=>a.slug===slug);
 if(!item)return reply(404,{});
 if(base!==base64(new Uint8Array(await hash(JSON.stringify([item.title,item.body])))))return reply(409,{});
 if(item.title===title.trim()&&item.body===body)return reply(200,{unchanged:true});
 item.title=title.trim();item.body=body;
 const content=enc.encode(JSON.stringify(next,null,2)+'\n');
 if(content.length>1000000)return reply(413,{});
 const result=await github(token,path,{branch:'main',message:'content(journal): update '+slug,sha:remote.sha,content:base64(content)});
 return reply(200,{commit:result.commit.sha.slice(0,8)});
}
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(!url.pathname.startsWith(prefix))return env.ASSETS.fetch(req);
 try{return await handle(req,env,url)}
 catch(e){return reply(['401','403','409','422'].includes(e.message)?Number(e.message):502,{error:e.step||'request '+e.name,upstream:e.upstream})}
}};
