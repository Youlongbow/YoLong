import time, urllib.request, urllib.parse, xml.etree.ElementTree as ET, concurrent.futures, json, hashlib, pathlib, datetime, email.utils, re
P=pathlib.Path('content/collector'); P.mkdir(parents=True,exist_ok=True)
Q=P/'pending.json'
old=json.loads(Q.read_text()) if Q.exists() else []
done_path=P/'processed.json'
done=set(json.loads(done_path.read_text())) if done_path.exists() else set()
now=datetime.datetime.now(datetime.timezone.utc)
started=time.monotonic()
status_path=P/'status.json'
previous=json.loads(status_path.read_text()) if status_path.exists() else {}
def save(path,data):
 tmp=path.with_suffix('.tmp')
 tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 tmp.replace(path)
queries=['Pakistan Balochistan security mining','Guinea Simandou mining protest','Africa mining strike security','Sahel attack kidnapping','DR Congo mining security','Nigeria kidnapping oil pipeline','Somalia security','Middle East shipping security','Red Sea maritime incident','Ukraine infrastructure disruption','Central Asia mining protest','Southeast Asia mining security','Chinese nationals overseas kidnapping robbery','Latin America mining protest','global port strike disruption','oil gas pipeline sabotage','Mozambique Tanzania security','Cameroon Chad security','Libya Iraq Syria security','UAE Gulf security']
queries += ['Chagai Nok Kundi Saindak Reko Diq security','Simandou railway port community Guinea','Guinée Simandou grève manifestation','Burkina Faso Mali Niger enlèvement mine','overseas Chinese workers security incident','Pakistan Balochistan site:thebalochistanpost.net','mining security site:mining.com','maritime security site:gcaptain.com']
queries += ['airport drone sightings flight suspension','unauthorized drone airport aviation regulator','drone incident critical infrastructure power outage','drone incident oil gas facility disruption','drone maritime incident commercial shipping','prison drone contraband conviction','unauthorized drone public event police','counter UAS airport safety incident','drone incident humanitarian operations','drone strike civilian infrastructure service disruption','drone incident mining operations','drone incident site:ukmto.org','drone airport site:faa.gov','drone incident site:caa.co.uk','drone incident site:un.org']
def collect(q):
 url='https://news.google.com/rss/search?'+urllib.parse.urlencode({'q':q+' when:3d','hl':'en-US','gl':'US','ceid':'US:en'})
 req=urllib.request.Request(url,headers={'User-Agent':'RAVEN RSS reader/1.0'})
 for attempt in range(3):
  try:
   with urllib.request.urlopen(req,timeout=15) as f: root=ET.fromstring(f.read(4000000))
   if root.find('channel') is None: raise ValueError('Invalid RSS channel')
   break
  except Exception:
   if attempt==2: raise
   time.sleep(2**attempt)
 out=[]
 for item in root.findall('./channel/item'):
  title=item.findtext('title',''); link=item.findtext('link',''); date=item.findtext('pubDate',''); source=item.findtext('source',''); source_node=item.find('source'); source_home=source_node.get('url','') if source_node is not None else ''
  if not title or not link or not date: continue
  try: dt=email.utils.parsedate_to_datetime(date)
  except (ValueError, TypeError, OverflowError): continue
  if dt.tzinfo is None: dt=dt.replace(tzinfo=datetime.timezone.utc)
  dt=dt.astimezone(datetime.timezone.utc)
  if now-dt>datetime.timedelta(days=3) or dt>now+datetime.timedelta(hours=2): continue
  key=hashlib.sha256(link.encode()).hexdigest()[:24]
  out.append(dict(id=key,title=title,discoveryUrl=link,source=source,sourceHome=source_home,published=dt.isoformat(),query=q))
 return out
seen={x['id']:x for x in old if x['id'] not in done}; before=len(seen); errors=[]; count=0; successes=[]; sources=set()
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
 futures={pool.submit(collect,q):q for q in queries}
 for f in concurrent.futures.as_completed(futures):
  try:
   items=f.result(); count+=len(items); successes.append(futures[f]); sources.update(x['source'] for x in items if x['source'])
   for x in items:
    if x['id'] not in done: seen.setdefault(x['id'],x)
  except Exception as e: errors.append({'query':futures[f],'error':str(e)})
save(Q,sorted(seen.values(),key=lambda x:x['published'],reverse=True))
save(status_path,dict(checked=now.isoformat(),queries=len(queries),raw=count,new=len(seen)-before,backlog=before,pending=len(seen),successful_queries=len(successes),successful_query_names=sorted(successes),reported_sources=sorted(sources),elapsed_seconds=round(time.monotonic()-started,2),last_success=now.isoformat() if successes else previous.get('last_success'),state='failed' if not successes else 'partial' if errors else 'empty' if not count else 'ok',errors=errors))
if not successes: raise SystemExit('All feeds failed')
