"""Independent public UAS archive importer. No paid APIs; offline translation.

Publication contains facts and source attribution only. Raw responses and licence
receipts stay outside the public build. Stable source IDs make reruns idempotent.
"""
import argparse, collections, concurrent.futures, datetime as dt, gzip, hashlib, io, json, os, re, subprocess, time, zipfile
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit
import requests, openpyxl
from difflib import SequenceMatcher
from bs4 import BeautifulSoup
from babel import Locale

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--cache', default=str(ROOT / '.uas-cache'))
parser.add_argument('--prepare-only', action='store_true')
args = parser.parse_args()
CACHE = Path(args.cache); CACHE.mkdir(parents=True, exist_ok=True)
NOW = dt.datetime.now(dt.timezone.utc).isoformat()
report = dict(startedAt=NOW, downloads=[], sources={}, errors=[], duplicates=[], excluded=[])
new = []
EN, ZH = Locale('en'), Locale('zh')
METHODS = {'attack':('Direct attack','直接袭击事件'),'payload':('Illicit payload transport','非法载荷运输'),'surveillance':('Illicit surveillance','非法监视'),'disruption':('Operational disruption','运营干扰'),'intrusion':('Unauthorized airspace entry','未经授权的空域侵入'),'sighting':('Drone sighting report','无人机目击报告'),'other':('Other UAS security incident','其他无人机安全事件')}

def clean(x): return re.sub(r'\s+', ' ', str(x or '')).strip()
def pair(en, zh=None): return {'en':clean(en), 'zh':clean(zh) if zh is not None else ''}
def country(code):
    return pair(EN.territories.get(code, 'Unspecified'), ZH.territories.get(code, '未注明')) if code != 'XN' else pair('International waters','国际水域')
def canonical(u):
    p=urlsplit(u);return urlunsplit((p.scheme,p.netloc.lower(),p.path.rstrip('/'),p.query,''))
def fetch(name,url,refresh=True):
    path=CACHE/name
    if path.exists() and (not refresh or os.environ.get('UAS_USE_CACHE')=='1'): return path.read_bytes()
    for attempt in range(3):
        try:
            r=requests.get(url,timeout=(20,90),headers={'User-Agent':'RAVEN-PublicArchive/1.0 (+https://www.ravenlong.com/uas/en/)'})
            r.raise_for_status();path.write_bytes(r.content)
            report['downloads'].append({'file':name,'url':url,'bytes':len(r.content),'sha256':hashlib.sha256(r.content).hexdigest()})
            return r.content
        except Exception as e:
            if attempt==2: raise RuntimeError(f'{url}: {e}') from e
            time.sleep(attempt+1)

def date_value(v):
    if isinstance(v,(dt.datetime,dt.date)): return v.strftime('%Y-%m-%d')
    s=clean(v)
    if re.fullmatch(r'\d{4}-\d{2}(-\d{2})?',s):return s
    for f in ('%m/%d/%Y','%m/%d/%y','%Y-%m-%d %H:%M:%S','%d/%m/%Y'):
        try:return dt.datetime.strptime(s,f).strftime('%Y-%m-%d')
        except ValueError:pass
    raise ValueError('Unparseable event date '+s)

def record(id,date,code,place,title,body,source,urls,method='other',actor='unknown',**kw):
    c=country(code);place=clean(place)
    r=dict(id=id,date=date,datePrecision='month' if len(date)==7 else 'day',countryCode=code,country=c,
           location=pair(place+', '+c['en'] if place else c['en'],place+'，'+c['zh'] if place else c['zh']),
           title=title,report=body,method=method,actor=actor,scenario=pair('Operator unspecified in the imported report.','导入报道未注明操作方。'),
           threatMethodology=pair(*METHODS[method]),source=source,sourceUrls=list(dict.fromkeys(urls)),recordKind='event',publishedAt=None)
    r.update(kw);return r

def classify(text, fallback='other'):
    s=text.lower()
    if re.search(r'\b(drone|uav) (attack|strike)|\b(attacked|struck|hit) by (a |an |suspected )?drone|drone.*\b(killed|wounded)\b',s):return 'attack'
    if re.search(r'contraband|smuggl|illicit.*deliver',s):return 'payload'
    if re.search(r'(airport|flight|match).*\b(suspend|halt|disrupt|clos|delay)|flights.*cancel',s):return 'disruption'
    if re.search(r'unauthori[sz]ed|restricted (zone|airspace)|airspace (violation|incursion)|without.*authori[sz]ation',s):return 'intrusion'
    if re.search(r'illegal surveillance|illicit surveillance|spying',s):return 'surveillance'
    if re.search(r'sighting|possible drone|drones? (seen|spotted|reported)|drone report',s):return 'sighting'
    return fallback

def source_stats(name,downloaded,accepted):report['sources'][name]={'downloadedRows':downloaded,'parsedRecords':accepted}

def restore_faa_snapshot():
    """Use previously downloaded official reports when the live endpoint fails.

    Count recovered records separately from new network downloads. Never overwrite
    a freshly parsed record with an older snapshot row.
    """
    path=ROOT/'docs/uas-import/faa-snapshot.json.gz'
    if not path.exists():return
    snapshot=json.loads(gzip.decompress(path.read_bytes()))
    assert snapshot['source']=='FAA' and snapshot['rawRows']==13134
    assert len(snapshot['records'])==13118
    seen={r['id'] for r in new};added=0
    for r in snapshot['records']:
        assert r['id'].startswith('faa-') and r['source']=='FAA'
        if r['id'] not in seen:new.append(r);seen.add(r['id']);added+=1
    stats=report['sources'].setdefault('FAA',{'downloadedRows':0,'parsedRecords':0})
    stats.update(snapshotRecordsAdded=added,snapshotRawRows=snapshot['rawRows'],snapshotDuplicatesRemoved=snapshot['duplicatesRemoved'],snapshotRetrievedAt=snapshot['retrievedAt'])

def load_faa():
    name='FAA';base='https://www.faa.gov/uas/resources/public_records/uas_sightings_report'
    page=fetch('faa-page',base);links=[]
    for a in BeautifulSoup(page,'html.parser').find_all('a',href=True):
        if 'Reported UAS Sightings' in a.get_text():links.append(urljoin(base,a['href']))
    count=0;start=len(new)
    def download(u):
        filename='faa-'+u.split('/')[-1];b=fetch(filename,u)
        if b[:2]!=b'PK':
            anchors=BeautifulSoup(b,'html.parser').find_all('a',href=True)
            target=next((urljoin(u,a['href']) for a in anchors if re.search(r'\.xlsx?(?:$|\?)',a['href'])),None)
            if not target:raise ValueError('No spreadsheet attachment '+u)
            u=target;filename='faa-'+u.split('/')[-1];b=fetch(filename,u)
        return u,filename,b
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        tasks={ex.submit(download,u):u for u in links}
        for fut in concurrent.futures.as_completed(tasks):
            try:u,filename,b=fut.result()
            except Exception as e:report['errors'].append({'source':name,'url':tasks[fut],'error':str(e)});continue
            w=openpyxl.load_workbook(io.BytesIO(b),read_only=True,data_only=True)
            for sheet in w:
                for rowno,row in enumerate(sheet.values,1):
                    if rowno==1 or not row or not row[0]:continue
                    count+=1
                    try:
                        date=date_value(row[0]);state=clean(row[1]);city=clean(row[2]);raw=clean(row[3])
                        if not raw:raise ValueError('Empty narrative')
                        code={'PUERTO RICO':'PR','PR':'PR','THE BAHAMAS':'BS','BIMINI':'BS','CANADA':'CA','GUAM':'GU','VI':'VI'}.get(state.upper(),'US')
                        place=', '.join(x.title() for x in (city,state) if x and x!='#N/A')
                        ident=hashlib.sha256((date+'|'+re.sub(r'\W','',raw.lower())).encode()).hexdigest()[:20]
                        en=f'FAA recorded a UAS sighting report for {place} on {date}.'
                        zh=f'FAA 收录了 {date} 在 {place} 的无人机目击报告。'
                        # Keep only explicit statements; absence is never interpreted.
                        if re.search(r'NO EVASIVE (ACTION|MANEUVER)',raw,re.I):en+=' The report states that no evasive action was taken or reported.';zh+='报告注明未采取或未报告避让动作。'
                        elif re.search(r'(TOOK|TAKEN|PERFORMED|INITIATED) EVASIVE|EVASIVE ACTION (TAKEN|WAS)',raw,re.I):en+=' Evasive action was reported.';zh+='报告提到采取了避让动作。'
                        if re.search(r'(POLICE|\bPD|\bLEO|LAW ENFORCEMENT|SHERIFF).*NOTIFIED',raw,re.I) and not re.search(r'NO (LEO|LAW ENFORCEMENT).*NOTIFIED',raw,re.I):en+=' The report records notification of law enforcement.';zh+='报告记载已通知执法部门。'
                        match=re.search(r'/(\d{4}[A-Z])/',raw)
                        if match:en+=f' The source time notation is {match[1]}.';zh+=f'原文时间标记为 {match[1]}。'
                        new.append(record('faa-'+ident,date,code,place,pair(f'UAS sighting report — {place}',f'无人机目击报告｜{place}'),pair(en,zh),name,[u],method='sighting',sourceRecord=f'{filename} / {sheet.title} / row {rowno}',originalReport=raw,sourceDataset=base))
                    except Exception as e:report['excluded'].append({'source':name,'file':filename,'row':rowno,'reason':str(e)})
    source_stats(name,count,len(new)-start)

def load_ledger():
    name='DroneLedger';d=json.loads(fetch('ledger','https://droneincidents.com/api/v1/incidents.json'));start=len(new)
    for x in d['incidents']:
        title=clean(x.get('pageTitle') or x['title']);body=clean(x['summary'])
        if re.search(r'drone.boat|\bUSV\b|uncrewed surface|unmanned surface',title+' '+body,re.I) and not re.search(r'aerial|\bUAV\b|airborne|aerial drone',title+' '+body,re.I):
            report['excluded'].append({'source':name,'id':x['id'],'reason':'Surface-vessel event, no aerial drone identified in summary'});continue
        method=classify(title+' '+body,'other')
        if re.search(r'^(It is|This is|The .* is) (unclear|unknown)|assessment',body,re.I):body=title
        sources=[{'name':s.get('label',''),'url':s['url'],'publishedAt':s.get('publishedAt') or s.get('published')} for s in x.get('sources',[]) if s.get('url')]
        title_pair=pair(title);body_pair=pair(body)
        if re.fullmatch(r'According to .+, drones were reported in .+ on .+\.',body):
            publisher=body.split('According to ',1)[1].split(', drones were reported',1)[0]
            body_pair['zh']=f'据 {publisher} 报道，{x["date"]} 在{country(x.get("countryCode","ZZ"))["zh"]} {x.get("place","")} 出现无人机活动。'
        if title.startswith('Drone report in '):title_pair['zh']=f'{country(x.get("countryCode","ZZ"))["zh"]} {x.get("place","")} 无人机活动报道'
        kind='event' if x.get('dateKind')=='event' and x.get('scope')=='single' else 'report'
        date=x.get('date') if kind=='event' else (x.get('windowStart') or '')
        # Statement/publication dates never become event dates.
        new.append(record('droneledger-'+x['id'],date,x.get('countryCode','ZZ'),x.get('place',''),title_pair,body_pair,name,[x['url']]+[s['url'] for s in sources],method=method,
                          recordKind=kind,publishedAt=min((s['publishedAt'] for s in sources if s['publishedAt']),default=None),dateEnd=x.get('windowEnd'),sources=sources,sourceRevision=x.get('revision'),sourceRecord=x['id']))
    source_stats(name,len(d['incidents']),len(new)-start)

def load_eodi():
    name='EODI';d=json.loads(fetch('eodi','https://droneobservatory.eu/datos/incidentes.geojson'));rows=[f['properties'] for f in d['features']]
    rows+=json.loads(fetch('eodi-unlocated','https://droneobservatory.eu/datos/incidentes_sin_ubicacion.json'))['incidentes'];start=len(new)
    for x in rows:
        title=x['titulo'].get('en') or x['titulo'].get('es');code=x['lugar'].get('pais','ZZ')
        startdate=x.get('tiempo',{}).get('inicio',{});date=startdate.get('valor','')[:10]
        if startdate.get('precision')=='mes':date=date[:7]
        method={'interrupcion_aeroportuaria':'disruption','incursion':'intrusion','sobrevuelo':'sighting'}.get(x['tipo'],classify(title))
        presence=x.get('presencia_dron');body=title+'.'
        # Source corrections are facts, not a RAVEN credibility rating.
        if presence in ('descartada','no_sustentada','no_acreditada'):
            changes=x.get('presencia_cambios',[])
            body+=' '+('The source archive records that the reported object was ruled out as a drone.' if presence=='descartada' else 'The source archive records that authorities closed the inquiry without substantiating the drone report.')
            method='sighting' if method=='intrusion' else method
        elif presence not in ('confirmada',):
            body='EODI records the following reported event: '+body
        attr=x.get('atribucion') or {};actor='state' if attr.get('tipo')=='estado' else ('individual' if attr.get('tipo')=='persona' else 'unknown')
        sources=[{'name':f.get('medio',''),'url':f['enlace'],'publishedAt':f.get('fecha',{}).get('valor')} for f in x.get('fuentes',[]) if f.get('enlace')]
        r=record('eodi-'+x['id'],date,code,x['lugar'].get('localidad',''),pair(title),pair(body),name,['https://droneobservatory.eu/en/'+x['id']]+[s['url'] for s in sources],method=method,actor=actor,sources=sources,publishedAt=min((s['publishedAt'] for s in sources if s['publishedAt']),default=None),sourceRecord=x['id'])
        if attr.get('actor'):r['scenario']=pair(f"{attr.get('autoridad','The cited authority')} attributed the event to {attr['actor']}.")
        new.append(r)
    source_stats(name,len(rows),len(new)-start)

def load_war():
    name='EODI conflict reports';rows=json.loads(fetch('eodi-ukraine','https://droneobservatory.eu/datos/ucrania.json'))['ataques'];start=len(new)
    for x in rows:
        target='UA' if x['sentido']=='RU_UA' else 'RU';j=x.get('jornada',{});date=j.get('desde','');end=j.get('hasta',date)
        origin_en='Ukrainian Air Force' if target=='UA' else 'Russian Ministry of Defence';origin_zh='乌克兰空军' if target=='UA' else '俄罗斯国防部'
        period=x.get('periodo',{});a=period.get('inicio',{}).get('valor',date);b=period.get('fin',{}).get('valor',end)
        en=f'{origin_en} reported drone activity directed at {country(target)["en"]} during the reporting window {a} to {b}.'
        zh=f'{origin_zh}通报了 {a} 至 {b} 时段针对{country(target)["zh"]}的无人机活动。'
        launched=x.get('lanzados',{}).get('total');down=x.get('derribados',{})
        if isinstance(launched,int):en+=f' The statement reported {launched} drones launched.';zh+=f'通报称发射了 {launched} 架无人机。'
        if isinstance(down,dict) and isinstance(down.get('min'),int):
            n=str(down['min']) if down.get('max')==down['min'] else f"{down['min']}–{down.get('max',down['min'])}"
            # Preserve the provider's distinction between destroyed and neutralised.
            cat=x.get('derribados_categoria','derribados');verb='shot down' if cat=='derribados' else 'neutralised';zhverb='击落' if cat=='derribados' else '处置'
            en+=f' It reported {n} drones {verb}.';zh+=f'通报称{zhverb}了 {n} 架无人机。'
        sources=[{'name':f.get('medio',''),'url':f['enlace'],'publishedAt':f.get('fecha',{}).get('valor')} for f in x.get('fuentes',[]) if f.get('enlace')]
        new.append(record('eodi-'+x['id'],date,target,'',pair(f'{origin_en}: drone activity report, {end}',f'{origin_zh}无人机活动通报｜{end}'),pair(en,zh),name,[s['url'] for s in sources],method='attack',actor='state',recordKind='aggregate',dateEnd=end,publishedAt=min((s['publishedAt'] for s in sources if s['publishedAt']),default=None),sources=sources,sourceRecord=x['id'],scenario=pair(f'{origin_en} statement concerning the Russia–Ukraine war.',f'{origin_zh}就俄乌战争发布的通报。'),reportingWindow={'start':a,'end':b}))
    source_stats(name,len(rows),len(new)-start)

def load_asrs():
    name='NASA ASRS';url='https://asrs.arc.nasa.gov/docs/rpsts/uas.pdf';fetch('asrs.pdf',url)
    subprocess.run(['pdftotext','-layout',str(CACHE/'asrs.pdf'),str(CACHE/'asrs.txt')],check=True)
    text=(CACHE/'asrs.txt').read_text();syn,narr=text.split('Report Narratives',1);summaries={}
    for acn,block in re.findall(r'ACN:\s*(\d+)\s*\(\d+ of \d+\)(.*?)(?=ACN:|\Z)',syn,re.S):summaries[acn]=clean(block.split('Synopsis',1)[-1])
    start=len(new)
    for acn,block in re.findall(r'ACN:\s*(\d+)\s*\(\d+ of \d+\)(.*?)(?=ACN:|\Z)',narr,re.S):
        date=re.search(r'Date\s*:\s*(\d{6})',block);state=re.search(r'State Reference\s*:\s*(\S+)',block);place=re.search(r'Locale Reference[^:]*:\s*([^\n]+)',block)
        if not date or acn not in summaries:continue
        date=date[1][:4]+'-'+date[1][4:];body=summaries[acn];location=clean(place[1]) if place else (state[1] if state else '')
        new.append(record('asrs-'+acn,date,'US',location,pair('ASRS '+acn+' — '+body),pair('A voluntary NASA ASRS report states: '+body),name,[url],method=classify(body,'sighting'),sourceRecord='ACN '+acn))
    source_stats(name,len(summaries),len(new)-start)

def translate(records):
    texts=list(dict.fromkeys(r[k]['en'] for r in records for k in ('title','report','scenario') if not r[k].get('zh')))
    if not texts:return
    import ctranslate2, sentencepiece
    model=CACHE/'model'/'translate-en_zh-1_9'
    if not (model/'model/model.bin').exists():
        b=fetch('en-zh.argosmodel','https://argos-net.com/v1/translate-en_zh-1_9.argosmodel',False)
        with zipfile.ZipFile(io.BytesIO(b)) as z:z.extractall(CACHE/'model')
    sp=sentencepiece.SentencePieceProcessor(model_file=str(model/'sentencepiece.model'))
    engine=ctranslate2.Translator(str(model/'model'),device='cpu',compute_type='int8',inter_threads=2,intra_threads=2)
    cp=CACHE/'translations.json';translations=json.loads(cp.read_text()) if cp.exists() else {}
    todo=[s for s in texts if s not in translations];print('Translation texts',len(todo),flush=True)
    for offset in range(0,len(todo),32):
        batch=todo[offset:offset+32]
        results=engine.translate_batch([sp.encode(s,out_type=str) for s in batch],beam_size=4,max_batch_size=32,max_decoding_length=512)
        for s,result in zip(batch,results):translations[s]=sp.decode(result.hypotheses[0]).replace('▁','').strip()
        cp.write_text(json.dumps(translations,ensure_ascii=False))
        if offset%128==0:print('Translated',min(offset+32,len(todo)),'/',len(todo),flush=True)
    for r in records:
        for k in ('title','report','scenario'):
            if not r[k].get('zh'):r[k]['zh']=translations[r[k]['en']]

def deduplicate(records):
    ids={};signatures={};urlkeys={};kept=[]
    for r in records:
        key=r['id'];duplicate=ids.get(key)
        # Date + country + locality + source URL identifies shared event coverage;
        # FAA workbook URLs are shared by many distinct reports and are excluded.
        sig=(r.get('date'),r.get('countryCode'),clean(r['title']['en']).lower(),clean(r['report']['en']).lower())
        if not duplicate and r.get('recordKind')=='event' and r.get('source')!='FAA':duplicate=signatures.get(sig)
        if not duplicate and r.get('source') in ('EODI','DroneLedger') and r.get('recordKind')=='event':
            for u in r['sourceUrls']:
                uk=(r['date'],r['countryCode'],r['location']['en'].lower(),canonical(u))
                other=urlkeys.get(uk)
                if other and other.get('source')!=r.get('source') and SequenceMatcher(None,other['title']['en'].lower(),r['title']['en'].lower()).ratio()>=.92:
                    duplicate=other;break
        if duplicate:
            report['duplicates'].append({'id':r['id'],'retained':duplicate['id'],'source':r.get('source')})
            duplicate['sourceUrls']=list(dict.fromkeys(duplicate['sourceUrls']+r['sourceUrls']))
            duplicate.setdefault('aliases',[]).append(r['id']);continue
        ids[key]=r;signatures[sig]=r;kept.append(r)
        if r.get('source') in ('EODI','DroneLedger'):
            for u in r['sourceUrls']:urlkeys[(r['date'],r['countryCode'],r['location']['en'].lower(),canonical(u))]=r
    return kept

def main():
    target=ROOT/'content/uas-historical.json';old=json.loads(target.read_text());existing=old['records'];existing_ids={r['id'] for r in existing}
    for fn in (load_faa,load_ledger,load_eodi,load_war,load_asrs):
        try:fn();print(fn.__name__,report['sources'],flush=True)
        except Exception as e:report['errors'].append({'source':fn.__name__,'error':str(e)});print('SOURCE ERROR',fn.__name__,e,flush=True)
    restore_faa_snapshot()
    if not new:raise SystemExit('No data retrieved; existing archive preserved')
    new.sort(key=lambda r:(r['source'],r['id']))
    records=deduplicate(new)
    # Enrich legacy rows without replacing their facts or claimed attribution.
    excluded_ids={('droneledger-'+e['id']) for e in report['excluded'] if e.get('source')=='DroneLedger' and e.get('id')}
    incoming_ids={r['id'] for r in records}|{alias for r in records for alias in r.get('aliases',[])}
    for x in existing:
        if x['id'] in excluded_ids:continue
        if x['id'] in incoming_ids:continue
        if x.get('report'):records.append(x);continue
        r=dict(x);r['report']=dict(x['title']);r['datePrecision']='month' if len(r['date'])==7 else 'day'
        code=next((c for term,c in [('UK','GB'),('Oman','OM'),('India','IN'),('Saudi Arabia','SA'),('New Zealand','NZ'),('Venezuela','VE'),('Syria','SY'),('Germany','DE')] if term in r['location']['en']),'ZZ')
        r['countryCode']=code;r['country']=country(code)
        r['recordKind']='event';r['publishedAt']=None;r['source']='Legacy archive';r['scenario']=pair('Attribution as recorded in the original reference.','主体归属沿用原始参考资料的表述。')
        r['actor']={'state-linked':'state','alleged terrorist':'terrorist'}.get(r['actor'],r['actor'])
        r['threatMethodology']=pair(*METHODS.get(r['method'],METHODS['other']))
        for k in ('reviewStatus','status'):r.pop(k,None)
        records.append(r)
    (CACHE/'prepared.json').write_text(json.dumps(records,ensure_ascii=False))
    if args.prepare_only:return
    translate(records)
    overrides_path=ROOT/'scripts/uas-translations.json'
    overrides=json.loads(overrides_path.read_text()) if overrides_path.exists() else {}
    for r in records:
        if r['id'] in overrides:
            for field,val in overrides[r['id']].items():r[field]['zh']=val
    for r in records:
        assert all(r[k].get(l) for k in ('title','report','scenario') for l in ('zh','en')),r['id']
        assert r['sourceUrls'],r['id']
        assert not r['date'] or re.fullmatch(r'\d{4}-\d{2}(-\d{2})?',r['date']),r['id']
    records.sort(key=lambda r:(r.get('date') or r.get('publishedAt') or '',r['id']),reverse=True)
    report.update(completedAt=dt.datetime.now(dt.timezone.utc).isoformat(),downloadedRows=sum(s['downloadedRows'] for s in report['sources'].values()),parsedRecords=len(new),duplicateCount=len(report['duplicates']),newRecords=sum(r['id'] not in existing_ids for r in records),totalRecords=len(records),countryCodes=sorted({r['countryCode'] for r in records if r['countryCode']!='ZZ'}),years=sorted({r['date'][:4] for r in records if r['date']}))
    for source,stats in report['sources'].items():
        stats['retainedRecords']=sum(r['source']==source for r in records);stats['newRecords']=sum(r['source']==source and r['id'] not in existing_ids for r in records)
    report['recordKinds']=dict(collections.Counter(r['recordKind'] for r in records))
    output={'schemaVersion':2,'updatedAt':report['completedAt'],'records':records}
    tmp=target.with_suffix('.tmp');tmp.write_text(json.dumps(output,ensure_ascii=False,separators=(',',':'))+'\n');tmp.replace(target)
    out=ROOT/'docs/uas-import';out.mkdir(parents=True,exist_ok=True)
    (out/'latest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    (CACHE/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print('RESULT',json.dumps({k:v for k,v in report.items() if k not in ('downloads','duplicates','excluded')},ensure_ascii=False),flush=True)

if __name__=='__main__':main()
