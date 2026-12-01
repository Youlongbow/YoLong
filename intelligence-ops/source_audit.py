"""Measure original-source retrieval independently of AI quota; no publication."""
import json, sqlite3
from pathlib import Path
from urllib.parse import urlsplit
from concurrent.futures import ThreadPoolExecutor
import source_fetch
ROOT=Path(__file__).resolve().parent
def main():
    approved=set(json.loads((ROOT/"publisher-hosts.json").read_text()))
    db=sqlite3.connect(ROOT/"ledger.sqlite")
    rows=db.execute("SELECT DISTINCT url FROM candidates ORDER BY url").fetchall()
    groups={}
    for (url,) in rows:
        host=urlsplit(url).hostname
        if host in approved: groups.setdefault(host,[]).append(url)
    urls=[]
    while len(urls)<100 and any(groups.values()):
        for host in sorted(groups):
            if groups[host] and len(urls)<100:
                urls.append(groups[host].pop(0))
    feed_dates={u:{'url':u,'published':d,'feed_url':f} for u,d,f in db.execute('SELECT url,published,feed_url FROM publisher_feed_dates')}
    def probe(url):
        try:
            record=source_fetch.fetch(url,approved,feed_dates.get(url))
            return {"url":url,"ok":True,"reported_date":record["reported_date"],"date_source":record.get("reported_date_source")}
        except Exception as exc:
            return {"url":url,"ok":False,"error":str(exc)[:2000]}
    with ThreadPoolExecutor(max_workers=4) as pool:
        results=list(pool.map(probe,urls))
    passed=sum(r["ok"] for r in results)
    by_host={}
    for result in results:
        host=urlsplit(result["url"]).hostname
        stats=by_host.setdefault(host,{"sample":0,"success":0})
        stats["sample"]+=1
        stats["success"]+=int(result["ok"])
    report={"by_host":by_host,"sample":len(results),"success":passed,"rate":passed/len(results) if results else None,"acceptance":len(results)>=100 and passed/len(results)>=.95,"results":results}
    (ROOT/"source-audit.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False))
if __name__=="__main__": main()
