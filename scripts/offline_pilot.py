import json, re, hashlib, datetime, pathlib
from urllib.parse import urlparse
import trafilatura
import argostranslate.package as pkg
import argostranslate.translate as tr

def main():
    batch=json.loads(pathlib.Path("content/collector/editor-batch.json").read_text())
    pkg.update_package_index()
    for a,b in [('en','zh'),('zh','en')]:
        p=next(p for p in pkg.get_available_packages() if p.from_code==a and p.to_code==b)
        pkg.install_from_path(p.download())
    results=[]
    seen=set()
    for item in batch['queue']:
        row={'id':item['id'],'status':'deferred'}
        try:
            url=(item.get('sourceResolution') or {}).get('url')
            if not url or urlparse(url).hostname=='news.google.com':
                raise ValueError('original URL unresolved')
            raw=trafilatura.fetch_url(url)
            doc=trafilatura.extract(raw,output_format='json',with_metadata=True)
            if not doc: raise ValueError('no article')
            d=json.loads(doc)
            body=d.get('text') or ''
            lang=d.get('language')
            if lang not in ('en','zh'): raise ValueError('unsupported or unknown language')
            if len(body)<300: raise ValueError('short article')
            if not d.get('date'): raise ValueError('missing article date')
            digest=hashlib.sha256(body.encode()).hexdigest()
            if digest in seen: raise ValueError('duplicate article')
            seen.add(digest)
            title=d.get('title')
            if not title: raise ValueError('missing title')
            excerpt=' '.join(re.split(r'(?<=[.!?。！？])\s+',body)[:2])[:500]
            other='zh' if lang=='en' else 'en'
            translated=tr.translate(excerpt,lang,other)
            if sorted(re.findall(r'\d+',excerpt))!=sorted(re.findall(r'\d+',translated)):
                raise ValueError('numeric mismatch')
            row.update(status='preview',source=url,reportedDate=d['date'],originalLanguage=lang,title=title,translatedTitle=tr.translate(title,lang,other),excerpt=excerpt,translation=translated)
        except Exception as e:
            row['reason']=str(e)
        results.append(row)
    pathlib.Path('offline-pilot-report.json').write_text(json.dumps({'batch':batch['collectionRunId'],'results':results},ensure_ascii=False,indent=2))
    print('Preview:',sum(r['status']=='preview' for r in results),'of',len(results))
    if not any(r['status']=='preview' for r in results): raise SystemExit(1)
if __name__=='__main__': main()
