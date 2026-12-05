import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';

const root='dist-pages';
const prefix='/YoLong/';
const raw='https://raw.githubusercontent.com/Youlongbow/YoLong/main';
const media=JSON.parse(readFileSync('content/media-map.json','utf8')).images||{};
const zh=JSON.parse(readFileSync('content/research-zh.json','utf8')).articles;
const en=JSON.parse(readFileSync('content/research-en.json','utf8')).articles;
if(zh.length!==en.length || zh.some(x=>!en.find(y=>y.slug===x.slug)))throw Error('Research catalog mismatch');
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function link(s){
 if(s.startsWith('/journal/'))return prefix+s.slice(1);
 if(s.startsWith('/assets/'))return raw+s;
 if(s.startsWith('https://')||s.startsWith('http://')||s.startsWith('mailto:'))return s;
 return '#';
}
function inline(s){
 return esc(s)
  .replace(/&lt;(\/?)b&gt;/gi,(_,end)=>end?'</strong>':'<strong>')
  .replace(/&lt;(\/?)i&gt;/gi,(_,end)=>end?'</em>':'<em>')
  .replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>')
  .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g,(_,name,url)=>'<a href="'+esc(link(url))+'" rel="noopener">'+name+'</a>');
}
function convertOriginalTable(input){
 const trs=[...input.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(x=>x[1]);
 const rows=trs.map(row=>[...row.matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)].map(x=>inline(x[1].replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim())));
 return '<div class="table-wrap"><table>'+rows.map((r,i)=>'<tr>'+r.map(cell=>'<'+(i?'td':'th')+'>'+cell+'</'+(i?'td':'th')+'>').join('')+'</tr>').join('')+'</table></div>';
}
function bodyHtml(body){
 const tables=[],images=[];
 let s=body.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi,m=>{const id=tables.push(convertOriginalTable(m))-1;return '\n\n@@TABLE:'+id+'@@\n\n';});
 s=s.replace(/<image\b[^>]*source="([^"]+)"[^>]*\/?>/gi,(_,src)=>{const url=media[src];if(!url)return '';const id=images.push(raw+url)-1;return '\n\n@@IMAGE:'+id+'@@\n\n';});
 const parts=[];let paragraph=[],markdownTable=[];
 const flush=()=>{
  if(paragraph.length){parts.push('<p>'+inline(paragraph.join(' ').trim())+'</p>');paragraph=[];}
  if(markdownTable.length){
   const rows=markdownTable.filter(x=>! /^\|\s*:?-{3,}/.test(x)).map(x=>x.replace(/^\||\|$/g,'').split('|').map(y=>inline(y.trim())));
   parts.push('<div class="table-wrap"><table>'+rows.map((r,i)=>'<tr>'+r.map(x=>'<'+(i?'td':'th')+'>'+x+'</'+(i?'td':'th')+'>').join('')+'</tr>').join('')+'</table></div>');markdownTable=[];
  }
 };
 for(const row of s.split('\n')){
  const line=row.trim(); if(!line){flush();continue;}
  let match=line.match(/^@@TABLE:(\d+)@@$/);
  if(match){flush();parts.push(tables[Number(match[1])]||'');continue;}
  match=line.match(/^@@IMAGE:(\d+)@@$/);
  if(match){flush();parts.push('<figure><img loading="lazy" src="'+esc(images[Number(match[1])])+'" alt="Research figure"></figure>');continue;}
  match=line.match(/^(#{1,5})\s+(.+)$/);
  if(match){flush();const n=Math.min(match[1].length+1,6);parts.push('<h'+n+'>'+inline(match[2])+'</h'+n+'>');continue;}
  if(/^\|.+\|$/.test(line)){if(paragraph.length)flush();markdownTable.push(line);continue;}
  if(markdownTable.length)flush();
  if(/^[-*]\s+/.test(line)){flush();parts.push('<p class="bullet">• '+inline(line.slice(2))+'</p>');continue;}
  paragraph.push(line);
 }
 flush();return parts.join('\n');
}
const styles=':root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0a0d11;color:#e5eaf0;font-family:system-ui,-apple-system,"Segoe UI","Noto Sans SC",sans-serif;line-height:1.74}a{color:#dce9ff}a:hover{color:#ffffff}header{border-bottom:1px solid #303744;padding:20px max(5vw,20px);display:flex;justify-content:space-between;gap:20px;align-items:center}header b{font-size:24px;letter-spacing:4px;color:#f0f4fb}header small{display:block;color:#939fb0;letter-spacing:2px}header nav a{margin-left:18px;text-decoration:none}main{width:min(960px,90vw);margin:56px auto 100px}.eyebrow{color:#eb4b52;font-size:12px;letter-spacing:3px;text-transform:uppercase}h1{font-size:clamp(28px,4vw,46px);line-height:1.27;font-weight:650;margin:16px 0 25px}h2{font-size:26px;margin:42px 0 14px}h3{font-size:20px;margin:36px 0 12px}h4,h5,h6{margin-top:28px}p{margin:14px 0;color:#d1d8e2}.sub{color:#909eae}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:15px;margin-top:35px}.card{background:#151b24;border:1px solid #303948;padding:22px;text-decoration:none;display:block;min-height:130px}.card:hover{border-color:#ba4752}.card strong{font-size:18px;line-height:1.4}.card small{display:block;margin-top:10px;color:#99a6b6}article{padding-top:12px}article p{font-size:16px}figure{margin:25px 0}img{max-width:100%;height:auto}.table-wrap{overflow-x:auto;margin:22px 0}table{border-collapse:collapse;min-width:480px;width:100%;font-size:14px}td,th{border:1px solid #354050;padding:10px 12px;vertical-align:top;text-align:left}th{background:#222b38;color:#fff}.pdf{display:inline-block;padding:11px 18px;border:1px solid #9d3b45;color:white;text-decoration:none;margin:18px 0 30px}.bullet{padding-left:10px}footer{padding:25px;border-top:1px solid #303744;text-align:center;color:#8e99a8;font-size:12px}';
function doc({lang,title,main,slug}){
 const other=lang==='zh'?'en':'zh';
 const alternate=slug?prefix+'journal/'+other+'/'+slug+'/':prefix+'journal/'+other+'/';
 const home=prefix+'journal/'+lang+'/';
 return '<!doctype html><html lang="'+(lang==='zh'?'zh-CN':'en')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index,follow"><title>'+esc(title)+' | RAVEN Research</title><style>'+styles+'</style></head><body><header><div><b>RAVEN</b><small>PREPARED FOR THE UNPREDICTABLE</small></div><nav><a href="'+home+'">'+(lang==='zh'?'研究与观点':'Research')+'</a><a href="'+alternate+'">'+(lang==='zh'?'EN':'中文')+'</a></nav></header><main>'+main+'</main><footer>RAVEN · Independent Security Research · GitHub-hosted research mirror</footer></body></html>';
}
function write(url,html){const file=path.join(root,url,'index.html');mkdirSync(path.dirname(file),{recursive:true});writeFileSync(file,html,'utf8');}
for(const [lang,articles] of [['zh',zh],['en',en]]){
 const list=articles.map(a=>'<a class="card" href="'+prefix+'journal/'+lang+'/'+esc(a.slug)+'/"><strong>'+esc(a.title)+'</strong><small>'+esc(a.date||'')+'</small></a>').join('');
 const index='<div class="eyebrow">RAVEN / JOURNAL</div><h1>'+(lang==='zh'?'研究与观点':'Research & Perspectives')+'</h1><p class="sub">'+(lang==='zh'?'完整研究档案：'+articles.length+'篇。所有文章均在本站托管。':'Complete research archive: '+articles.length+' articles, hosted independently.')+'</p><div class="cards">'+list+'</div>';
 write('journal/'+lang,doc({lang,title:lang==='zh'?'研究与观点':'Research & Perspectives',main:index}));
 for(const a of articles){
  const pdf=a.pdfPath?'<a class="pdf" href="'+esc(raw+a.pdfPath)+'" target="_blank" rel="noopener">'+(lang==='zh'?'打开完整PDF报告':'Read full PDF report')+'</a>':'';
  const page='<div class="eyebrow">RAVEN / JOURNAL</div><h1>'+esc(a.title)+'</h1><p class="sub">'+esc(a.date||'')+'</p><article>'+bodyHtml(a.body)+pdf+'</article>';
  write('journal/'+lang+'/'+a.slug,doc({lang,title:a.title,main:page,slug:a.slug}));
 }
}
write('', '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url='+prefix+'journal/zh/"><title>RAVEN</title><a href="'+prefix+'journal/zh/">研究与观点 / Research</a>');
console.log('RAVEN_GITHUB_PAGES_RESEARCH_READY',JSON.stringify({chinese:zh.length,english:en.length,articles:zh.length+en.length}));
