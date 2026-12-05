import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const app=readFileSync('assets/app.js','utf8');
const escaping=app.match(/^const esc = .*;$/m)?.[0];
const start=app.indexOf('function richInline(');
const end=app.indexOf('function researchCard(',start);
if(!escaping||start<0||end<0)throw Error('Missing journal renderer definitions');
const renderSource=escaping+'\n'+app.slice(start,end)+'\nthis.renderer={richBody,renderImportedNotionTable};';
const catalogs=['zh','en'].map(lang=>({lang,articles:JSON.parse(readFileSync('content/research-'+lang+'.json','utf8')).articles}));
let tables=0, rows=0, checked=0;
for(const {lang,articles} of catalogs){
 const ctx={lang,renderCourseTable:()=>null,mediaMap:{images:{}},txt:{missingMedia:'',original:''},oldHome:{zh:'',en:''}};
 runInNewContext(renderSource,ctx,{filename:'journal-renderer-from-app.js'});
 for(const a of articles){
  checked++;
  const matches=[...a.body.matchAll(/<table\b[\s\S]*?<\/table>/gi)].map(m=>m[0]);
  const rendered=ctx.renderer.richBody(a.body,'');
  for(const raw of matches){
   const html=ctx.renderer.renderImportedNotionTable(raw);
   const originalRowCount=[...raw.matchAll(/<tr\b/gi)].length;
   const resultRowCount=[...html.matchAll(/<tr>/gi)].length;
   if(resultRowCount!==originalRowCount)throw Error('Lost rows: '+lang+'/'+a.slug+' expected '+originalRowCount+' got '+resultRowCount);
   if(!html.startsWith('<div class="article-table"><table>'))throw Error('No real HTML table: '+lang+'/'+a.slug);
   if(/&lt;\s*(?:table|tr|td|colgroup|col)\b|<colgroup\b|<col\s/i.test(html))throw Error('Leaked Notion tag in '+lang+'/'+a.slug);
   if(/<td[^>]*>\s*<\/td>/.test(html) && originalRowCount===0)throw Error('Empty table in '+lang+'/'+a.slug);
   tables++; rows+=resultRowCount;
  }
  const htmlTableCount=[...rendered.matchAll(/<div class="article-table"><table>/g)].length;
  if(htmlTableCount<matches.length)throw Error('Full article lost imported tables: '+lang+'/'+a.slug+' source='+matches.length+' output='+htmlTableCount);
  if(/&lt;\s*(?:table|colgroup|col|tr|td)\b|<colgroup\b|<col\s/i.test(rendered))throw Error('Visible escaped table markup: '+lang+'/'+a.slug);
  if(lang==='zh'&&a.slug==='pakistan-drc-mining-comparison'){
   for(const expected of ['<th scope="col">指标</th>','<th scope="col">含义</th>','<td>目标重要性</td>','<th scope="col">巴基斯坦（俾路支）</th>','<th scope="col">刚果（金）</th>','<td>200-400+</td>']){
    if(!rendered.includes(expected))throw Error('Missing screenshot regression cell '+expected);
   }
  }
 }
}
if(tables<20)throw Error('Unexpectedly low Notion table coverage '+tables);
console.log('RAVEN_JOURNAL_TABLES_OK',JSON.stringify({articles:checked,tables,rows}));
