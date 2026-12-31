import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const site=JSON.parse(readFileSync('content/site.json','utf8'));
const records={};
for(const lang of ['zh','en']){
 records[lang]={
  pages:JSON.parse(readFileSync('content/pages-'+lang+'.json','utf8')).pages,
  security:JSON.parse(readFileSync('content/security-'+lang+'.json','utf8')).events,
  research:JSON.parse(readFileSync('content/research-'+lang+'.json','utf8')).articles,
  capabilities:JSON.parse(readFileSync('content/capabilities-'+lang+'.json','utf8')).items,
  training:JSON.parse(readFileSync('content/training-'+lang+'.json','utf8')).modules
 };
}
const origin='https://www.ravenlong.com';
const xml=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const attr=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const plain=v=>String(v??'').replace(/<[^>]+>/g,' ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*#_]/g,' ').replace(/\s+/g,' ').trim();
const short=(v,n=170)=>Array.from(plain(v)).slice(0,n).join('');
const routeUrl=r=>origin+'/'+r+'/';
const alt=(r,l)=>(r==='zh'||r==='en')?l:r.replace(/\/(zh|en)(?=\/|$)/,'/'+l);
function metadata(route){
 const parts=route.split('/');
 const lang=parts.includes('en')?'en':'zh';
 const data=records[lang];
 let title=lang==='zh'?site.sections.zh.headline:site.sections.en.headline;
 let desc=site.sections[lang].lead;
 if(route==='zh'||route==='en'){title=lang==='zh'?'中国海外安保与安全风险研究':'Chinese Overseas Security & Security Risk Research';desc=lang==='zh'?'RAVEN 是面向中国企业海外运营的独立安全知识平台，涵盖海外安保、境外公共安全、矿业安全、风险评估、危机管理、全球安全情报、安防工程与HEAT培训。':'RAVEN covers Chinese overseas security, mining security, risk assessment, crisis management, global security intelligence and HEAT training.';}
 let article=false;
 let date='';
 const cat=parts[0];
 if(['about','experience','contact','training'].includes(cat)){
  const page=data.pages.find(x=>x.slug===cat);
  if(page){title=page.title;desc=page.presentation?.lead||short(page.body,175);}
  if(cat==='training'&&parts[2]){
   const lesson=data.training.find(x=>x.slug===parts[2]);
   if(lesson){title=lesson.title||title;desc=lesson.summary||short(lesson.body,175);}
  }
 }else if(cat==='journal'){
  title=lang==='zh'?'海外安保研究与观点':'Overseas Security Research & Perspectives';
  desc=site.sections[lang].researchLead;
  if(parts[2]){
   const item=data.research.find(x=>x.slug===parts[2]);
   if(item){title=item.title;desc=item.excerpt||item.summary||short(item.body,175);date=item.date||'';article=true;}
  }
 }else if(cat==='security'){
  title=lang==='zh'?'海外安全风险与全球运营动态':'Global Security & Operational Intelligence';
  desc=site.sections[lang].monitoringLead;
  if(parts[2]){
   const item=data.security.find(x=>x.slug===parts[2]);
   if(item){title=item.title;desc=item.summary||short(item.body,175);date=item.date||'';article=true;}
  }
 }else if(cat==='lab'){
  title=lang==='zh'?'安防设计实验室':'Security Design Lab';
  desc=lang==='zh'?'通过可交互三维概念模型探索物理安防、电子安防设备及设计原理。':'Explore physical security, electronic security and design principles through interactive three-dimensional concept models.';
 }else if(cat==='capabilities'){
  title=lang==='zh'?'专业领域':'Security Capabilities';
  desc=site.sections[lang].capabilitiesLead;
  if(parts[2]){
   const item=data.capabilities.find(x=>x.slug===parts[2]);
   if(item){title=item.title;desc=item.summary||desc;}
  }
 }
 return {lang,title:short(title,52)+' | RAVEN',desc:short(desc,158),date,article};
}
const routes=['zh','en','journal/zh','journal/en','security/zh','security/en'];
for(const lang of ['zh','en']){
 const d=records[lang];
 for(const x of d.security)routes.push('security/'+lang+'/'+x.slug);
 for(const x of d.research)routes.push('journal/'+lang+'/'+x.slug);
 for(const x of d.pages)routes.push(x.slug+'/'+lang);
 for(const x of d.training)routes.push('training/'+lang+'/'+x.slug);
 routes.push('capabilities/'+lang,'lab/'+lang);
 for(const x of d.capabilities)routes.push('capabilities/'+lang+'/'+x.slug);
}

function extendedDescription(route,current){
 const segments=route.split('/');
 const lang=segments.includes('en')?'en':'zh';
 const extra=lang==='zh'?'RAVEN 聚焦海外复杂环境安全管理，结合真实项目实践、原创研究和运营经验，提供能够直接用于风险判断、安保体系建设及项目决策的专业内容。':'RAVEN publishes original field-informed research and practical security architecture guidance for overseas project leaders, corporate security teams and operators facing complex threat environments.';
 if(Array.from(current).length>=70)return short(current,158);
 return short(current+' '+extra,158);
}
function crawlableBody(route){
 const parts=route.split('/');
 const lang=parts.includes('en')?'en':'zh';
 const d=records[lang];
 const cat=parts[0],detail=parts[2]||null;
 const refs=[];
 const intro=[];
 if(cat==='zh'||cat==='en'){
  intro.push(site.sections[lang].supporting,site.sections[lang].capabilitiesLead,site.sections[lang].researchLead,site.sections[lang].monitoringLead);
  refs.push(...d.capabilities.map(x=>({url:'/capabilities/'+lang+'/'+x.slug+'/',title:x.title,desc:x.summary})));
  refs.push(...d.research.slice(0,5).map(x=>({url:'/journal/'+lang+'/'+x.slug,title:x.title,desc:x.summary||x.excerpt||x.body})));
  refs.push(...d.security.slice(0,5).map(x=>({url:'/security/'+lang+'/'+x.slug,title:x.title,desc:x.summary||x.body})));
 }else if(cat==='lab'){
  intro.push(lang==='zh'?'物理安防、电子安防与安防设计原理：围栏、防撞柱、门禁、视频监控、照明、系统集成及CPTED。':'Physical security, electronic security and design principles: fencing, bollards, access control, video surveillance, lighting, integration and CPTED.');
 }else if(cat==='journal'&&!detail){
  intro.push(site.sections[lang].researchLead);
  refs.push(...d.research.slice(0,35).map(x=>({url:'/journal/'+lang+'/'+x.slug,title:x.title,desc:x.excerpt||x.summary||x.body})));
 }else if(cat==='security'&&!detail){
  intro.push(site.sections[lang].monitoringLead);
  refs.push(...d.security.slice(0,35).map(x=>({url:'/security/'+lang+'/'+x.slug,title:x.title,desc:x.summary||x.body})));
 }else if(cat==='capabilities'&&!detail){
  intro.push(site.sections[lang].capabilitiesLead);
  refs.push(...d.capabilities.map(x=>({url:'/capabilities/'+lang+'/'+x.slug,title:x.title,desc:x.summary})));
 }else{
  if(cat==='training'&&!detail){
   refs.push(...d.training.map(x=>({url:'/training/'+lang+'/'+x.slug+'/',title:x.title,desc:x.summary||x.body})));
  }
  const item=cat==='journal'?d.research.find(x=>x.slug===detail):
   cat==='security'?d.security.find(x=>x.slug===detail):
   cat==='capabilities'?d.capabilities.find(x=>x.slug===detail):
   cat==='training'&&detail?d.training.find(x=>x.slug===detail):
   d.pages.find(x=>x.slug===cat);
  if(item){
   intro.push(item.summary||item.excerpt||item.presentation?.lead||item.lead||'');
   // Capability pages store their visible copy in structured fields, not body.
   // Publish that same substantive content in the first HTTP response.
   if(cat==='capabilities'){
    intro.push(item.lead,...(item.intro||[]));
    intro.push(...(item.approach||[]).map(x=>x.title+'：'+x.text));
    intro.push(...(item.deliverables||[]),...(item.contexts||[]));
    refs.push(...(item.links||[]).map(x=>({url:x.href,title:x.label,desc:''})));
   }
   const markdown=item.body||'';
   // Extract paragraphs from original published content while preserving text and attribution.
   const paragraphs=markdown.split(/\n{2,}/).map(x=>short(x,650))
    .filter(x=>x.length>30 && !/^(https?:\/\/|notion-file-block|<image)/i.test(x))
    .slice(0,cat==='contact'?16:32);
   intro.push(...paragraphs);
  }
 }
 const paragraphs=intro.filter(Boolean).map(x=>'<p>'+attr(short(x,850))+'</p>').join('');
 const related=refs.map(x=>'<article><h2><a href="'+attr(x.url.replace(/\/?$/,'/'))+'">'+attr(short(x.title,150))+'</a></h2><p>'+attr(short(x.desc,260))+'</p></article>').join('');
 return '<section aria-label="'+(lang==='zh'?'页面正文':'Page content')+'">'+paragraphs+related+'</section>';
}

const sourceHtml=readFileSync('dist/index.html','utf8');
function asHtml(route){
 const m=metadata(route);
 m.desc=extendedDescription(route,m.desc);
 const target=routeUrl(route);
 const zh=routeUrl(alt(route,'zh'));
 const en=routeUrl(alt(route,'en'));
 const heroImage=origin+'/assets/media/brand/raven-original-4x-3240.webp';
 const person={'@type':'Person','@id':origin+'/#author',name:'Raven Long',url:routeUrl('about/'+m.lang)};
 const publisher={'@type':'Organization','@id':origin+'/#publisher',name:'RAVEN',url:origin+'/',logo:{'@type':'ImageObject',url:origin+'/assets/media/brand/raven-mark-light.png'}};
 const website={'@type':'WebSite','@id':origin+'/#website',name:'RAVEN',alternateName:'Raven Long',url:origin+'/',inLanguage:['zh-CN','en'],publisher:{'@id':publisher['@id']}};
 const page={'@type':route.startsWith('about/')?'ProfilePage':'WebPage','@id':target+'#webpage',name:m.title,description:m.desc,url:target,inLanguage:m.lang==='zh'?'zh-CN':'en',isPartOf:{'@id':website['@id']},publisher:{'@id':publisher['@id']}};
 if(route.startsWith('about/'))page.mainEntity={'@id':person['@id']};
 const graph=[website,publisher,person,page];
 if(m.article){
  const article={'@type':'Article','@id':target+'#article',headline:m.title.replace(/ \| RAVEN$/,''),description:m.desc,url:target,inLanguage:page.inLanguage,author:{'@id':person['@id']},publisher:{'@id':publisher['@id']},mainEntityOfPage:{'@id':page['@id']}};
  if(/^\d{4}-\d{2}-\d{2}$/.test(m.date))article.datePublished=m.date;
  page.mainEntity={'@id':article['@id']};graph.push(article);
 }
 const ld={'@context':'https://schema.org','@graph':graph};
 const extra='<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">'+ '<link rel="canonical" href="'+attr(target)+'">'+
 '<link rel="alternate" hreflang="zh-CN" href="'+attr(zh)+'">'+
 '<link rel="alternate" hreflang="en" href="'+attr(en)+'">'+
 '<link rel="alternate" hreflang="x-default" href="'+attr(zh)+'">'+
 '<meta property="og:type" content="'+(m.article?'article':'website')+'">'+
 '<meta property="og:site_name" content="RAVEN">'+
 '<meta property="og:title" content="'+attr(m.title)+'">'+
 '<meta property="og:description" content="'+attr(m.desc)+'">'+
 '<meta property="og:url" content="'+attr(target)+'">'+
 '<meta property="og:image" content="'+attr(heroImage)+'">'+
 '<meta name="twitter:card" content="summary_large_image">'+
 '<script type="application/ld+json">'+JSON.stringify(ld).replace(/</g,'\\u003c')+'</script>';
 const nav='<nav aria-label="RAVEN"><a href="/'+m.lang+'/">'+(m.lang==='zh'?'首页':'Home')+'</a> · '+
 '<a href="/about/'+m.lang+'/">'+(m.lang==='zh'?'关于我':'About')+'</a> · '+
 '<a href="/experience/'+m.lang+'/">'+(m.lang==='zh'?'经历':'Experience')+'</a> · '+
 '<a href="/journal/'+m.lang+'/">'+(m.lang==='zh'?'研究与观点':'Journal')+'</a> · '+
 '<a href="/security/'+m.lang+'/">'+(m.lang==='zh'?'安全动态':'Security Intelligence')+'</a> · '+
 '<a href="/training/'+m.lang+'/">'+(m.lang==='zh'?'HEAT安全培训':'HEAT Training')+'</a> · '+
 '<a href="/capabilities/'+m.lang+'/">'+(m.lang==='zh'?'专业领域':'Expertise')+'</a> · '+
 '<a href="/lab/'+m.lang+'/">'+(m.lang==='zh'?'安防实验室':'Design Lab')+'</a> · '+
 '<a href="/uas/'+m.lang+'/">'+(m.lang==='zh'?'无人机安全':'UAS Security')+'</a> · '+
 '<a href="/contact/'+m.lang+'/">'+(m.lang==='zh'?'联系':'Contact')+'</a></nav>';
 const initial='<main class="seo-first-paint" style="padding:9vh 7vw;max-width:1150px"><h1 style="font-size:clamp(28px,4vw,52px);line-height:1.3;font-weight:600">'+attr(m.title)+'</h1><p style="font-size:16px;line-height:1.8;color:#bbb">'+attr(m.desc)+'</p>'+crawlableBody(route)+nav+'</main>';
 return sourceHtml.replace('<html lang="zh">','<html lang="'+m.lang+'">')
  .replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+attr(m.desc)+'">')
  .replace(/<title>[^<]*<\/title>/,'<title>'+attr(m.title)+'</title>')
  .replace('</head>',extra+'</head>')
  .replace('<div id="app"></div>','<div id="app">'+initial+'</div>');
}
for(const route of routes)writeFileSync(join('dist',route,'index.html'),asHtml(route));
writeFileSync('dist/index.html',asHtml('zh'));
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n'+
'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+
 routes.map(r=>'<url><loc>'+xml(routeUrl(r))+'</loc><xhtml:link rel="alternate" hreflang="zh-CN" href="'+xml(routeUrl(alt(r,'zh')))+'"/><xhtml:link rel="alternate" hreflang="en" href="'+xml(routeUrl(alt(r,'en')))+'"/></url>').join('\n')+'\n</urlset>\n';
writeFileSync('dist/sitemap.xml',sitemap);
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nDisallow: /content/collector/\nSitemap: '+origin+'/sitemap.xml\n');
console.log('SEO_READY',{routes:routes.length,sitemap:origin+'/sitemap.xml',canonicalHost:origin});
