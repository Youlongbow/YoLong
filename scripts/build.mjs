import { cpSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const site=JSON.parse(readFileSync('content/site.json','utf8'));
const security={zh:JSON.parse(readFileSync('content/security-zh.json','utf8')),en:JSON.parse(readFileSync('content/security-en.json','utf8'))};
const research={zh:JSON.parse(readFileSync('content/research-zh.json','utf8')),en:JSON.parse(readFileSync('content/research-en.json','utf8'))};
const pages={zh:JSON.parse(readFileSync('content/pages-zh.json','utf8')),en:JSON.parse(readFileSync('content/pages-en.json','utf8'))};
const training={zh:JSON.parse(readFileSync('content/training-zh.json','utf8')),en:JSON.parse(readFileSync('content/training-en.json','utf8'))};
const capabilities={zh:JSON.parse(readFileSync('content/capabilities-zh.json','utf8')),en:JSON.parse(readFileSync('content/capabilities-en.json','utf8'))};

if (!site.sections?.zh || !site.sections?.en) throw Error('Missing localized site copy');
if (security.zh.events.length !== security.en.events.length || security.zh.events.length < 125) throw Error('Security archive count differs by language');
for(let i=0;i<security.zh.events.length;i++){
  const zh=security.zh.events[i],en=security.en.events[i];
  if(zh.slug!==en.slug || zh.date!==en.date || !zh.body || !en.body)throw Error('Incomplete bilingual security record '+i);
}
for(const lang of ['zh','en']){
 const ids=research[lang].articles.map(a=>a.slug);
 if(new Set(ids).size!==ids.length)throw Error('Duplicate research slug '+lang);
 if(research[lang].articles.some(a=>!a.body || !a.title))throw Error('Incomplete research article '+lang);
 if(pages[lang].pages.length !== 4 || training[lang].modules.length !== 11)throw Error('Missing site pages or training modules '+lang);
 if(training[lang].modules.some(m=>!m.body || [m.body,...(m.lessons||[]).map(l=>l.text||''),...(m.guided?.stages||[]).flatMap(s=>[s.brief,...(s.teaching||[]),...(s.documents||[]).map(d=>d.body),...(s.dialogue||[]).map(d=>d.text)]),m.independentLab?.context||'',...(m.independentLab?.tasks||[]).flatMap(t=>[t.prompt,...t.options,t.explanation,t.demonstration])].join('').length<1000))throw Error('Incomplete HEAT text '+lang);
 if(capabilities[lang].items.length!==5||capabilities[lang].items.some(m=>!m.title||!m.summary||m.approach.length<3))throw Error('Incomplete capability profiles '+lang);
}

rmSync('dist',{recursive:true,force:true});
mkdirSync('dist',{recursive:true});
cpSync('assets','dist/assets',{recursive:true});
// Collector queues are internal pipeline state, not public website assets.
cpSync('content','dist/content',{recursive:true,filter:src=>!/^content[\\/]collector(?:[\\/]|$)/.test(src)});
// IndexNow requires a public verification key at the domain root.
copyFileSync('856c1a00e9bf46aaa0049b19d18aac90.txt','dist/856c1a00e9bf46aaa0049b19d18aac90.txt');

// Content-addressed JSON and app script keep every bilingual release coherent,
// even when a visitor's browser or Cloudflare has an earlier pages-zh/en.json cached.
const revisions={};
for(const lang of ['zh','en']){
 const bytes=readFileSync('content/pages-'+lang+'.json');
 const revision=createHash('sha256').update(bytes).digest('hex').slice(0,12);
 revisions[lang]=revision;
 writeFileSync(join('dist','content','pages-'+lang+'.'+revision+'.json'),bytes);
}
// HEAT data and renderer travel together as content-addressed assets.
const trainingRevisions={};
for(const lang of ['zh','en']){
 const bytes=readFileSync('content/training-'+lang+'.json');
 const revision=createHash('sha256').update(bytes).digest('hex').slice(0,12);
 trainingRevisions[lang]=revision;
 writeFileSync(join('dist','content','training-'+lang+'.'+revision+'.json'),bytes);
}
const heatSource=readFileSync('assets/heat-course.mjs');
const heatFile='heat-course.'+createHash('sha256').update(heatSource).digest('hex').slice(0,12)+'.mjs';
writeFileSync(join('dist','assets',heatFile),heatSource);
execFileSync(process.execPath,['scripts/test-heat-course.mjs'],{stdio:'inherit'});
const appSource=readFileSync('assets/app.js','utf8');
const marker="const CONTENT_DATA_REVISIONS={zh:'',en:''};";
if(!appSource.includes(marker))throw Error('Missing versioned page data marker');
const labSource=readFileSync('assets/security-lab.js');
const labRevision=createHash('sha256').update(labSource).digest('hex').slice(0,12);
const labFile='security-lab.'+labRevision+'.js';
writeFileSync(join('dist','assets',labFile),labSource);
// Optional map resources must never block the daily intelligence release.
const geoDir=join('dist','assets','geo');
mkdirSync(geoDir,{recursive:true});
const mapResources=[
 ['countries.geojson','https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson'],
 ['maplibre-gl.js','https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js'],
 ['maplibre-gl.css','https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css']
];
await Promise.all(mapResources.map(async ([name,url])=>{
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error(String(response.status));
  const bytes=Buffer.from(await response.arrayBuffer());
  if(name.endsWith('.geojson')&&JSON.parse(bytes.toString()).type!=='FeatureCollection')throw Error('Invalid boundaries');
  if(bytes.length<1000||bytes.length>24000000)throw Error('Unexpected resource size');
  writeFileSync(join(geoDir,name),bytes);
  console.log('MAP_RESOURCE',name,bytes.length);
 }catch(err){console.warn('MAP_RESOURCE_FALLBACK',name,err.message)}
}));
const topicSource=readFileSync('assets/security-topics.mjs');
const topicFile='security-topics.'+createHash('sha256').update(topicSource).digest('hex').slice(0,12)+'.mjs';
writeFileSync(join('dist','assets',topicFile),topicSource);
const mapSource=Buffer.from(readFileSync('assets/event-map.js','utf8').replace('./security-topics.mjs','./'+topicFile));
const mapRevision=createHash('sha256').update(mapSource).digest('hex').slice(0,12);
const mapFile='event-map.'+mapRevision+'.js';
writeFileSync(join('dist','assets',mapFile),mapSource);
execFileSync(process.execPath,['--input-type=module','--check'],{input:mapSource,stdio:['pipe','inherit','inherit']});
const appContent=appSource.replace("const TRAINING_DATA_REVISIONS={zh:'',en:''};",'const TRAINING_DATA_REVISIONS='+JSON.stringify(trainingRevisions)+';').replace('./heat-course.mjs','./'+heatFile).replace('./security-topics.mjs','./'+topicFile).replace(marker,'const CONTENT_DATA_REVISIONS='+JSON.stringify(revisions)+';').replace('./security-lab.js','./'+labFile).replace('./event-map.js','./'+mapFile);
const appRevision=createHash('sha256').update(appContent)
 .update(readFileSync('content/site.json'))
 .update(readFileSync('content/research-zh.json'))
 .update(readFileSync('content/research-en.json'))
 .update(readFileSync('content/security-zh.json'))
 .update(readFileSync('content/security-en.json'))
 .digest('hex').slice(0,12);
const versionedApp='app.'+appRevision+'.js';
writeFileSync(join('dist','assets',versionedApp),appContent);
writeFileSync(join('dist','assets','app.js'),appContent);
 // Public deployment identity: no credentials, only content-addressed artifact names.
 writeFileSync(join('dist','content','lab-release.json'),JSON.stringify({schema:1,renderer:labRevision,rendererPath:'/assets/'+labFile,app:appRevision,appPath:'/assets/'+versionedApp},null,2)+'\n');


// Content-addressed stylesheet URLs keep CDN and browser caches from serving an old hero.
const cssContent=readFileSync('assets/editorial.css');
const cssHash=createHash('sha256').update(cssContent).digest('hex').slice(0,12);
const versionedCss='editorial.'+cssHash+'.css';
writeFileSync(join('dist','assets',versionedCss),cssContent);
// Loading identity uses content-addressed CSS to avoid stale transition artwork.
const transitionCss=readFileSync('assets/transition.css');
const transitionHash=createHash('sha256').update(transitionCss).digest('hex').slice(0,12);
const transitionFile='transition.'+transitionHash+'.css';
writeFileSync(join('dist','assets',transitionFile),transitionCss);
const html=readFileSync('index.html','utf8')
 .replace('/assets/editorial.css','/assets/'+versionedCss)
 .replace('/assets/transition.css','/assets/'+transitionFile)
 .replace('/assets/app.js','/assets/'+versionedApp);
writeFileSync('dist/index.html',html);

// Content always changes together with the displayed bilingual HTML.
writeFileSync('dist/_headers',[
  '# RAVEN editorial content should never remain stale after a release.',
  '/',
  '  Cache-Control: no-cache, must-revalidate',
  '/security/*',
  '  Cache-Control: no-cache, must-revalidate',
  '/content/*',
  '  Cache-Control: no-store, max-age=0',
  '/assets/app.js',
  '  Cache-Control: no-cache, must-revalidate',
  '/lab/*',
  '  Cache-Control: no-store, max-age=0, must-revalidate',
  '/lab',
  '  Cache-Control: no-store, max-age=0, must-revalidate',
  '/training/*',
  '  Cache-Control: no-cache, must-revalidate',
  '/about/*',
  '  Cache-Control: no-cache, must-revalidate',
  '/experience/*',
  '  Cache-Control: no-cache, must-revalidate',
  '/zh/',
  '  Cache-Control: no-cache, must-revalidate',
  '/en/',
  '  Cache-Control: no-cache, must-revalidate'
].join('\n')+'\n');


const routes=['zh','en','journal/zh','journal/en','security/zh','security/en'];
for(const lang of ['zh','en']){
 for(const event of security[lang].events) routes.push('security/'+lang+'/'+event.slug);
 for(const article of research[lang].articles) routes.push('journal/'+lang+'/'+article.slug);
 for(const page of pages[lang].pages)routes.push(page.slug+'/'+lang);
 for(const module of training[lang].modules)routes.push('training/'+lang+'/'+module.slug);
 routes.push('capabilities/'+lang,'lab/'+lang);
 for(const item of capabilities[lang].items)routes.push('capabilities/'+lang+'/'+item.slug);
}
for (const route of routes){
 const dest=join('dist',route);
 mkdirSync(dest,{recursive:true});
 writeFileSync(join(dest,'index.html'),html);
}
const id = value => String(value||'').replace(/-/g,'');
const redirects=[
 '/lab /lab/zh/ 302',
 '/security /security/zh/ 302',
 '/security/ /security/zh/ 302',
 '/p/2f83102210ef8055896fcecd3254a5a6 /zh/ 301',
 '/p/2f53102210ef8047931acda0fd9bf6dd /en/ 301',
 '/p/2f83102210ef81ba8732eba57dd2aee8 /journal/zh/ 301',
 '/p/2f63102210ef800e9932dcdc7e003942 /journal/en/ 301'
];
for(const lang of ['zh','en']){
 redirects.push('/p/'+id(security[lang].sourcePageId)+' /security/'+lang+'/ 301');
 for(const record of pages[lang].pages){
  redirects.push('/p/'+id(record.sourceId)+' /'+record.slug+'/'+lang+'/ 301');
 }
 for(const article of research[lang].articles){
  redirects.push('/p/'+id(article.originalNotionId)+' /journal/'+lang+'/'+article.slug+'/ 301');
 }
 for(const module of training[lang].modules){
  redirects.push('/p/'+id(module.sourceId)+' /training/'+lang+'/'+module.slug+'/ 301');
 }
}
// Ignore missing legacy IDs and deduplicate by source path.
const uniqueRedirects=new Map();
for(const rule of redirects){
 const [source,target,status]=rule.trim().split(/\s+/);
 if(source==='/p/'||!source||!target)continue;
 if(uniqueRedirects.has(source)){
  if(uniqueRedirects.get(source)!==rule)console.warn('REDIRECT_CONFLICT',source,uniqueRedirects.get(source),rule);
  continue;
 }
 uniqueRedirects.set(source,rule);
}
writeFileSync('dist/_redirects',[...uniqueRedirects.values()].join('\n')+'\n');
console.log('REDIRECTS_VALIDATED',uniqueRedirects.size);

writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /\n');
// Produce crawlable per-route HTML, canonical URLs, structured data and sitemap.
execFileSync(process.execPath,['scripts/seo.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/build-research.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/media-audit.mjs'],{stdio:'inherit'});
// Isolated static careers preview on the existing Cloudflare site; independent subdomain remains unchanged until cutover.
const careersJobs=JSON.parse(readFileSync('careers/jobs.json','utf8'));
if(!Array.isArray(careersJobs)||careersJobs.length<241||new Set(careersJobs.map(j=>j.id)).size!==careersJobs.length)throw Error('Careers archive incomplete');
mkdirSync('dist/careers',{recursive:true});
for(const file of ['index.html','style.css','app.js','jobs.json'])copyFileSync(join('careers',file),join('dist/careers',file));
console.log('CAREERS_STATIC_PREVIEW',careersJobs.length);

console.log(JSON.stringify({status:'preview-built',routes:routes.length,securityRecords:security.zh.events.length,localizedResearchPages:research.zh.articles.length+research.en.articles.length,trainingModules:training.zh.modules.length+training.en.modules.length,legacyRedirects:redirects.length,styleRevision:cssHash}));

execFileSync(process.execPath,['scripts/build-uas.mjs'],{stdio:'inherit'});

// Final public asset boundary: never deploy internal collection state.
rmSync('dist/content/collector',{recursive:true,force:true});
const queue=JSON.parse(readFileSync('content/collector/editor-queue.json','utf8'));
const queueKey=Array.isArray(queue)?null:Object.keys(queue).filter(k=>Array.isArray(queue[k])).sort((a,b)=>queue[b].length-queue[a].length)[0];
const records=queueKey===null?queue:queue[queueKey];
if(!Array.isArray(records))throw Error('Unsupported collector queue schema');
const queueDir='dist/content/collector';
mkdirSync(queueDir,{recursive:true});
const shards=[];
let batch=[],bytes=2;
function flushQueue(){
 if(!batch.length)return;
 const name='editor-queue-'+String(shards.length+1).padStart(4,'0')+'.json';
 writeFileSync(join(queueDir,name),JSON.stringify(batch));
 shards.push({file:name,count:batch.length});
 batch=[];bytes=2;
}
for(const record of records){
 const size=Buffer.byteLength(JSON.stringify(record))+1;
 if(size>20*1024*1024)throw Error('Single queue record exceeds shard limit');
 if(bytes+size>20*1024*1024)flushQueue();
 batch.push(record);bytes+=size;
}
flushQueue();
const metadata=queueKey===null?null:Object.fromEntries(Object.entries(queue).filter(([k])=>k!==queueKey));
writeFileSync(join(queueDir,'editor-queue-index.json'),JSON.stringify({schema:1,queueKey,metadata,total:records.length,shards}));
if(shards.reduce((n,s)=>n+s.count,0)!==records.length)throw Error('Queue shard count mismatch');
console.log('COLLECTOR_QUEUE_SHARDED',JSON.stringify({total:records.length,shards}));
function auditAssetSizes(dir){
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const path=join(dir,entry.name);
  if(entry.isDirectory())auditAssetSizes(path);
  else if(statSync(path).size>25*1024*1024)throw Error('Cloudflare asset exceeds 25 MiB: '+path);
 }
}
auditAssetSizes('dist');
console.log('PUBLIC_ASSET_SIZE_CHECK_OK');
