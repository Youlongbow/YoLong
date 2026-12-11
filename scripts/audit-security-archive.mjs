#!/usr/bin/env node
// Read-only bilingual RAVEN archive editorial audit; does not modify event JSON.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const read=l=>JSON.parse(readFileSync(resolve(root,'content/security-'+l+'.json'),'utf8')).events;
const zh=read('zh'),en=read('en'),english=new Map(en.map(x=>[x.slug,x]));
const brokenTitle=t=>/[,，、:：;；]$/.test(String(t||'').trim())||/^(?:新闻|NewsFeed|Breaking)$/i.test(String(t||'').trim());
const marine=/海|航|船|港|渡|码头|海峡|油轮|货轮|水域|海军|海事|航运|海上/;
const same=(x,y)=>String(x||'').trim()===String(y||'').trim();
const findings=[],counts={totalZh:zh.length,totalEn:en.length,uneditedRaw:0,shortZh:0,brokenZhTitles:0,genericZhRegion:0,suspectedMaritimeMismatch:0,bilingualMismatch:0,missingSource:0};
const duplicates=new Map();
for(const z of zh){
 const e=english.get(z.slug),issues=[],raw=z.slug.startsWith('auto-')&&same(z.body,z.summary);
 if(!e||e.date!==z.date)issues.push('bilingual_mismatch');
 if(raw){issues.push('legacy_raw_excerpt');counts.uneditedRaw++}
 if(String(z.body||'').length<180){issues.push('short_zh_body');counts.shortZh++}
 if(brokenTitle(z.title)){issues.push('fragmentary_zh_title');counts.brokenZhTitles++}
 if(z.region==='全球'){issues.push('generic_location');counts.genericZhRegion++}
 if(z.category==='maritime'&&!marine.test((z.title||'')+' '+(z.summary||''))){issues.push('suspected_category_mismatch');counts.suspectedMaritimeMismatch++}
 if(!e||e.date!==z.date)counts.bilingualMismatch++;
 if(!(z.sourceUrls||[]).some(u=>/^https:\/\/[^/]+\//.test(u))){issues.push('missing_usable_source');counts.missingSource++}
 for(const u of z.sourceUrls||[]){
  try{
   const parsed=new URL(u);parsed.hash='';
   for(const k of [...parsed.searchParams.keys()])if(/^utm_|^traffic_source$|^fbclid$/.test(k))parsed.searchParams.delete(k);
   const key=parsed.host+parsed.pathname+parsed.search;
   duplicates.set(key,[...(duplicates.get(key)||[]),z.slug]);
  }catch{}
 }
 if(issues.length)findings.push({slug:z.slug,date:z.date,titleZh:z.title,titleEn:e?.title||'',category:z.category,region:z.region,sourceUrl:z.sourceUrls?.[0]||'',issues});
}
counts.possibleSourceDuplicates=[...duplicates.values()].filter(a=>a.length>1).length;
findings.sort((a,b)=>Number(b.issues.includes('legacy_raw_excerpt'))-Number(a.issues.includes('legacy_raw_excerpt'))||b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
const report={generatedAt:new Date().toISOString(),scope:'main bilingual security archives',counts,recordsWithFindings:findings.length,findings,possibleSharedSourceSlugs:[...duplicates.entries()].filter(([k,v])=>v.length>1).map(([source,slugs])=>({source,slugs}))};
if(process.argv.includes('--json'))process.stdout.write(JSON.stringify(report,null,2)+'\n');
else{console.log('RAVEN_SECURITY_ARCHIVE_EDITORIAL_AUDIT',JSON.stringify({counts,recordsWithFindings:findings.length}));if(process.argv.includes('--write'))writeFileSync(resolve(root,'docs/security-archive-editorial-audit.json'),JSON.stringify(report,null,2)+'\n');}
if(process.argv.includes('--check-new')){
 const baseline=new Set(JSON.parse(readFileSync(resolve(root,'docs/security-legacy-unedited-baseline.json'),'utf8')).slugs);
 const newlyUnedited=findings.filter(x=>x.issues.includes('legacy_raw_excerpt')&&!baseline.has(x.slug));
 if(newlyUnedited.length){console.error('New unreviewed source excerpts:',newlyUnedited.map(x=>x.slug).join(', '));process.exitCode=1;}
}
