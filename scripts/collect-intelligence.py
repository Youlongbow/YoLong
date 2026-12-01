import urllib.request, urllib.parse, xml.etree.ElementTree as ET, concurrent.futures, json, hashlib, pathlib, datetime, email.utils, re
P=pathlib.Path('content/collector'); P.mkdir(parents=True,exist_ok=True)
Q=P/'pending.json'
old=json.loads(Q.read_text()) if Q.exists() else []
done_path=P/'processed.json'
done=set(json.loads(done_path.read_text())) if done_path.exists() else set()
now=datetime.datetime.now(datetime.timezone.utc)
queries=['Pakistan Balochistan security mining','Guinea Simandou mining protest','Africa mining strike security','Sahel attack kidnapping','DR Congo mining security','Nigeria kidnapping oil pipeline','Somalia security','Middle East shipping security','Red Sea maritime incident','Ukraine infrastructure disruption','Central Asia mining protest','Southeast Asia mining security','Chinese nationals overseas kidnapping robbery','Latin America mining protest','global port strike disruption','oil gas pipeline sabotage','Mozambique Tanzania security','Cameroon Chad security','Libya Iraq Syria security','UAE Gulf security']
def collect(q):
 url='https://news.google.com/rss/search?'+urllib.parse.urlencode({'q':q+' when:3d','hl':'en-US','gl':'US','ceid':'US:en'})
 req=urllib.request.Request(url,headers={'User-Agent':'RAVEN RSS reader/1.0'})
 with urllib.request.urlopen(req,timeout=25) as f: root=ET.fromstring(f.read(4000000))
 out=[]
 for item in root.findall('./channel/item'):
  title=item.findtext('title',''); link=item.findtext('link',''); date=item.findtext('pubDate',''); source=item.findtext('source',''); source_node=item.find('source'); source_home=source_node.get('url','') if source_node is not None else ''
  if not title or not link or not date: continue
  try: dt=email.utils.parsedate_to_datetime(date)
  except ValueError: continue
  if now-dt>datetime.timedelta(days=3): continue
  key=hashlib.sha256(re.sub(r'\W+',' ',title.lower()).encode()).hexdigest()[:24]
  out.append(dict(id=key,title=title,discoveryUrl=link,source=source,sourceHome=source_home,published=dt.isoformat(),query=q))
 return out
seen={x['id']:x for x in old if x['id'] not in done}; before=len(seen); errors=[]; count=0
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
 futures={pool.submit(collect,q):q for q in queries}
 for f in concurrent.futures.as_completed(futures):
  try:
   items=f.result(); count+=len(items)
   for x in items:
    if x['id'] not in done: seen.setdefault(x['id'],x)
  except Exception as e: errors.append({'query':futures[f],'error':str(e)})
Q.write_text(json.dumps(sorted(seen.values(),key=lambda x:x['published'],reverse=True),ensure_ascii=False,indent=2)+'\n')
(P/'status.json').write_text(json.dumps(dict(checked=now.isoformat(),queries=len(queries),raw=count,new=len(seen)-before,pending=len(seen),successful_queries=len(queries)-len(errors),errors=errors),indent=2)+'\n')
if len(errors)==len(queries): raise SystemExit('All feeds failed')
