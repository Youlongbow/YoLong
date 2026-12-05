import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const origin='https://www.ravenlong.com';
const expected=JSON.parse(readFileSync('dist/content/research-release.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const wait=Number(process.env.RESEARCH_DEPLOY_WAIT_SECONDS||0)*1000;
const end=Date.now()+wait;
const paths=[...expected.articles.map(a=>({path:a.path,sha256:a.htmlSha256,kind:'article',lang:a.lang,title:a.title})),...expected.pdfs.map(p=>({...p,kind:'pdf'}))];
for(const path of new Set(expected.articles.flatMap(a=>a.images)))paths.push({path,kind:'image',sha256:sha(readFileSync('dist'+path))});
for(;;){
 const result={origin,checkedAt:new Date().toISOString(),articles:22,pdfs:9,checks:[]};
 let cursor=0;
 await Promise.all(Array.from({length:5},async()=>{
  while(cursor<paths.length){
   const item=paths[cursor++];
   try{
    const response=await fetch(origin+item.path,{signal:AbortSignal.timeout(30000),cache:'no-store'});
    const bytes=Buffer.from(await response.arrayBuffer());
    const valid=response.ok&&sha(bytes)===item.sha256;
    result.checks.push({...item,status:response.status,bytes:bytes.length,passed:valid});
   }catch(e){result.checks.push({...item,passed:false,error:String(e)})}
  }
 }));
 result.checks.sort((a,b)=>a.path.localeCompare(b.path));
 result.passed=result.checks.every(x=>x.passed);
 mkdirSync('artifacts',{recursive:true});
 writeFileSync('artifacts/research-live-acceptance.json',JSON.stringify(result,null,2)+'\n');
 if(result.passed){console.log('RESEARCH_LIVE_VERIFIED',JSON.stringify({articles:22,pdfs:9,images:paths.length-31,origin}));break;}
 console.log('RESEARCH_PENDING',result.checks.filter(x=>!x.passed).map(x=>({path:x.path,status:x.status,error:x.error})));
 if(Date.now()>=end)throw Error('Published research differs from the checked build; see acceptance artifact');
 await new Promise(r=>setTimeout(r,20000));
}
