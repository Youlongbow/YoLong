import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {renderCourseTable} from '../assets/course-tables.js';

// Use the browser's exact renderer so the first response retains every paragraph,
// table, local image and attachment, rather than a shortened SEO extract.
const app=readFileSync('assets/app.js','utf8');
const esc=app.match(/^const esc = .*;$/m)[0];
const renderer=app.slice(app.indexOf('function richInline('),app.indexOf('function researchCard('));
const hero=app.slice(app.indexOf('function articleHero('),app.indexOf('function securityDetail('));
const detail=app.slice(app.indexOf('function researchDetail('),app.indexOf('function capabilityIndex('));
const mediaMap=JSON.parse(readFileSync('content/media-map.json','utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifest={schema:1,articles:[],pdfs:[]};
for(const lang of ['zh','en']){
 const researchData=JSON.parse(readFileSync(`content/research-${lang}.json`,'utf8'));
 for(const record of researchData.articles){
  const ctx={lang,slug:record.slug,researchData,mediaMap,renderCourseTable,document:{},txt:{journal:lang==='zh'?'研究与观点':'Research & Perspectives'}};
  runInNewContext(esc+'\n'+renderer+'\n'+hero+'\n'+detail+'\nthis.result=researchDetail();',ctx);
  const path=`/journal/${lang}/${record.slug}/`;
  const file='dist'+path+'index.html';
  const other=lang==='zh'?'en':'zh';
  const nav=`<header class="top shell"><a class="logo" href="/${lang}/">RAVEN</a><nav><a href="/journal/${lang}/">${ctx.txt.journal}</a> · <a href="/journal/${other}/${record.slug}/" hreflang="${other}">${other==='zh'?'中文':'English'}</a></nav></header>`;
  const html=readFileSync(file,'utf8').replace(/<main class="seo-first-paint"[\s\S]*?<\/main>/,nav+'<main class="interior-layout section-journal">'+ctx.result+'</main>');
  if(html.includes('seo-first-paint'))throw Error('Article prerender failed '+path);
  if(/href="[^"]*(?:notion\.so|notion\.com|notion\.site)/i.test(ctx.result))throw Error('Legacy outbound link '+path);
  if(/�|&lt;\/?(?:table|tr|td|colgroup|toggle)\b/.test(ctx.result))throw Error('Unrendered article markup '+path);
  const images=[...ctx.result.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m=>m[1]);
  for(const image of images)if(!image.startsWith('/assets/')||!existsSync('dist'+image))throw Error('Missing local research image '+image);
  writeFileSync(file,html);
  manifest.articles.push({lang,slug:record.slug,title:record.title,path,bodySha256:sha(record.body),htmlSha256:sha(html),images:[...new Set(images)],tables:(ctx.result.match(/<table>/g)||[]).length,sections:(ctx.result.match(/id="article-section-/g)||[]).length,pdf:record.pdfPath||null});
 }
}
const pdfs=JSON.parse(readFileSync('content/journal-attachments.json','utf8')).publications;
for(const pdf of pdfs){
 const bytes=readFileSync('dist'+pdf.path);
 if(bytes.subarray(0,5).toString()!=='%PDF-')throw Error('Invalid PDF '+pdf.path);
 manifest.pdfs.push({title:pdf.title,path:pdf.path,bytes:bytes.length,sha256:sha(bytes)});
}
if(manifest.articles.length!==22||manifest.pdfs.length!==9)throw Error('Research inventory changed');
writeFileSync('dist/content/research-release.json',JSON.stringify(manifest,null,2)+'\n');
console.log('RESEARCH_COMPLETE',JSON.stringify({articles:22,pdfs:9,images:manifest.articles.reduce((n,a)=>n+a.images.length,0),tables:manifest.articles.reduce((n,a)=>n+a.tables,0)}));
