import json, re, hashlib, datetime, pathlib, subprocess, sys
from urllib.parse import urlsplit
from difflib import SequenceMatcher
from concurrent.futures import ThreadPoolExecutor
import time
import trafilatura
from googlenewsdecoder import gnewsdecoder
import argostranslate.package as pkg
import argostranslate.translate as tr

P=pathlib.Path('content')
subprocess.run([sys.executable,'scripts/collect-intelligence.py'],check=True)
archives={l:json.loads((P/f'security-{l}.json').read_text()) for l in ('en','zh')}
assert [e['slug'] for e in archives['en']['events']]==[e['slug'] for e in archives['zh']['events']]
pkg.update_package_index()
for a,b in [('en','zh'),('zh','en')]:
    if not any(p.from_code==a and p.to_code==b for p in pkg.get_installed_packages()):
        pkg.install_from_path(next(p for p in pkg.get_available_packages() if p.from_code==a and p.to_code==b).download())
def norm(s): return re.sub(r'[^\w]+',' ',s.lower()).strip()
def canonical(s):
    u=urlsplit(s); return u.netloc.lower()+u.path.rstrip('/')
seen={canonical(u) for e in archives['en']['events'] for u in e.get('sourceUrls',[])}
titles=[norm(e['title']) for e in archives['en']['events'][:300]]
ids={i for e in archives['en']['events'] for i in e.get('candidateIds',[])}
today=datetime.datetime.now(datetime.timezone.utc).date()
count=0
started=time.monotonic()
for item in json.loads((P/'collector/pending.json').read_text()):
    if time.monotonic()-started>2400: break
    if count>=40: break
    if item['id'] in ids or item['published'][:10]<str(today-datetime.timedelta(days=3)): continue
    try:
        title=item['title'].removesuffix(' - '+item.get('source',''))
        if any(SequenceMatcher(None,norm(title),t).ratio()>.88 for t in titles): continue
        url=(item.get('sourceResolution') or {}).get('url') or item['discoveryUrl']
        if urlsplit(url).hostname=='news.google.com':
            resolved=gnewsdecoder(url,interval=0)
            if not resolved.get('status'): raise ValueError('unresolved source')
            url=resolved['decoded_url']
        if urlsplit(url).scheme!='https' or canonical(url) in seen: continue
        raw=trafilatura.fetch_url(url)
        doc=json.loads(trafilatura.extract(raw,output_format='json',with_metadata=True) or '{}')
        body=doc.get('text','')
        if len(body)<150: raise ValueError('no usable article')
        title=doc.get('title') or title
        lang=doc.get('language') or ('zh' if re.search(r'[\u4e00-\u9fff]',title) else 'en')
        if lang not in ('en','zh'): continue
        excerpt=re.split(r'(?<=[.!?。！？])\s+',body)[0][:450]
        if len(excerpt)<60: continue
        other='zh' if lang=='en' else 'en'
        translated=tr.translate(excerpt,lang,other)
        tt=tr.translate(title,lang,other)
        if sorted(re.findall(r'\d+',excerpt))!=sorted(re.findall(r'\d+',translated)): continue
        en=title if lang=='en' else tt
        signal=(en+' '+(excerpt if lang=='en' else translated)).lower()
        if not re.search(r'attack|strike|kidnap|abduct|protest|clash|security|robbery|disrupt|suspend|shutdown|sanction|blockade|explosion|militant|mine|mining|pipeline|drone|conflict|violence|closure',signal): continue
        category=next((c for c,p in [('personnel','kidnap|abduct|robbery'),('energy','pipeline|oilfield|gas field|power plant'),('maritime','vessel|shipping|port|maritime'),('transport','railway|road closure|airport'),('regulatory','permit|license|sanction')] if re.search(p,signal)),'security')
        query=item.get('query','')
        regions={'Pakistan':'Pakistan','Chagai':'Pakistan / Balochistan','Guinea':'Guinea','Guinée':'Guinea','Simandou':'Guinea / Simandou','DR Congo':'DR Congo','Nigeria':'Nigeria','Somalia':'Somalia','Sahel':'Sahel','Middle East':'Middle East','Red Sea':'Red Sea','Ukraine':'Ukraine','Central Asia':'Central Asia','Southeast Asia':'Southeast Asia','Latin America':'Latin America'}
        region=next((v for k,v in regions.items() if query.startswith(k)),'Global')
        common=dict(slug='auto-'+item['id'],date=str(today),category=category,sourceUrls=[url],candidateIds=[item['id']])
        if re.search(r'\b(drone|uav|uas|unmanned aircraft)s?\b',signal):
            method='other'
            if re.search(r'attack|strike|explosion',signal): method='attack'
            elif re.search(r'contraband|smuggl',signal): method='payload'
            elif re.search(r'flight suspension|airport closure|disruption|cancelled flights',signal): method='disruption'
            elif re.search(r'unauthorized|unauthorised|airspace violation',signal): method='intrusion'
            common['uasCategory']=method
            common['incidentTypes']=['drone-attack'] if method=='attack' else ['uas-security']
        for l,t,b in [(lang,title,excerpt),(other,tt,translated)]:
            rg=region if l=='en' else tr.translate(region,'en','zh')
            archives[l]['events'].append(dict(common,title=t,summary=b,body=b,region=rg))
        count+=1; seen.add(canonical(url)); titles.append(norm(en)); ids.add(item['id'])
        print('Accepted',common['slug'],en,flush=True)
    except Exception as exc: print('Skipped',item['id'],str(exc)[:200],flush=True)
if not count: raise SystemExit('No new publishable records')
for l,a in archives.items():
    a['events'].sort(key=lambda e:e['slug'])
    a['events'].sort(key=lambda e:e['date'],reverse=True)
    a['total']=len(a['events']); a['snapshotDate']=str(today)
    (P/f'security-{l}.json').write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n')
print('New bilingual records:',count)
