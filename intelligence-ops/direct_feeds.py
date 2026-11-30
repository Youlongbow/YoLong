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
    run=datetime.now(timezone.utc).isoformat()
    for name,url in FEEDS.items():
        count=0
        error=None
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
                count+=1
        except Exception as exc: error=str(exc)[:500]
        with db: db.execute("INSERT INTO feed_runs VALUES(?,?,?,?)",(run,name,count,error))
        print(json.dumps({"source":name,"count":count,"error":error}))
    state.initialize(db)
    db.commit()
if __name__=="__main__": main()
