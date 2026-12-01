"""Independent direct RSS discovery; publisher links remain unverified candidates."""
import hashlib,json,sqlite3,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit
from datetime import datetime,timezone
import state
ROOT=Path(__file__).resolve().parent
FEEDS={"TBP":"https://thebalochistanpost.net/feed/","SKILLINGS":"https://www.skillings.net/feed/","COURTHOUSE":"https://www.courthousenews.com/feed/","MINING":"https://www.mining.com/feed/","OFFSHORE":"https://www.offshore-energy.biz/feed/","DAWN":"https://www.dawn.com/feeds/home","ALJAZEERA":"https://www.aljazeera.com/xml/rss/all.xml","AFRICANEWS":"https://www.africanews.com/feed/rss","MININGTECH":"https://www.mining-technology.com/feed/","HELLENIC":"https://www.hellenicshippingnews.com/feed/"}
def main():
    approved=set(json.loads((ROOT/"publisher-hosts.json").read_text()))
    db=sqlite3.connect(ROOT/"ledger.sqlite")
    db.execute("CREATE TABLE IF NOT EXISTS feed_runs(run TEXT,source TEXT,count INTEGER,error TEXT)")
    db.execute("CREATE TABLE IF NOT EXISTS feed_health(source TEXT PRIMARY KEY, failures INTEGER NOT NULL, next_at REAL NOT NULL, last_error TEXT)")
    db.execute("CREATE TABLE IF NOT EXISTS publisher_feed_dates(url TEXT PRIMARY KEY, published TEXT NOT NULL, feed_url TEXT NOT NULL, observed_at TEXT NOT NULL)")
    import time
    run=datetime.now(timezone.utc).isoformat()
    for name,url in FEEDS.items():
        count=0
        error=None
        previous=db.execute("SELECT failures,next_at FROM feed_health WHERE source=?",(name,)).fetchone()
        if previous and previous[1]>time.time():
            print(json.dumps({"source":name,"count":0,"deferred":True,"next_at":previous[1]}))
            continue
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"RAVEN-Intelligence/1.0"})
            with urllib.request.urlopen(req,timeout=20) as response:
                root=ET.fromstring(response.read(4000000))
            if root.find("channel") is None: raise ValueError("RSS channel missing")
            for item in root.findall("./channel/item"):
                link=item.findtext("link","")
                if urlsplit(link).scheme!="https" or urlsplit(link).hostname not in approved: continue
                ident=hashlib.sha256(link.encode()).hexdigest()
                with db:
                    db.execute("INSERT OR IGNORE INTO candidates VALUES(?,?,?,?,?,?,?)",(ident,item.findtext("title",""),link,item.findtext("pubDate",""),name,run,"DISCOVERED"))
                    db.execute("INSERT OR IGNORE INTO candidate_groups VALUES(?,?)",(ident,"DIRECT-"+name))
                    if item.findtext("pubDate") and urlsplit(url).hostname==urlsplit(link).hostname:
                        db.execute("INSERT OR IGNORE INTO publisher_feed_dates VALUES(?,?,?,?)",(link,item.findtext("pubDate"),url,run))
                count+=1
        except Exception as exc: error=str(exc)[:500]
        if not count and not error: error="No approved article links returned"
        failures=(previous[0] if previous else 0)+1 if error else 0
        next_at=time.time()+min(86400,1800*2**min(failures,6)) if error else 0
        with db:
            db.execute("INSERT INTO feed_runs VALUES(?,?,?,?)",(run,name,count,error))
            db.execute("INSERT OR REPLACE INTO feed_health VALUES(?,?,?,?)",(name,failures,next_at,error))
        print(json.dumps({"source":name,"count":count,"error":error}))
    state.initialize(db)
    db.commit()
if __name__=="__main__": main()
