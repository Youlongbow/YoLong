import concurrent.futures as cf
import state
import datetime as dt
import hashlib
import json
import pathlib
import sqlite3
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent
CONFIG = json.loads((ROOT / "config.json").read_text())
def now():
    return dt.datetime.now(dt.timezone.utc).isoformat()
def collect(item):
    key, query = item
    start = now()
    locale = {"FR":("fr","FR","FR:fr"),"AR":("ar","SA","SA:ar"),"UR":("ur","PK","PK:ur"),"ZH":("zh-CN","CN","CN:zh-Hans")}.get(key[:2],("en-US","US","US:en"))
    try:
        url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": query + " when:3d", "hl":locale[0],"gl":locale[1],"ceid":locale[2]})
        req = urllib.request.Request(url, headers={"User-Agent":"RAVEN-Intelligence/1.0"})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=20) as response:
                    root = ET.fromstring(response.read(4000000))
                if root.find("channel") is None: raise ValueError("Missing RSS channel")
                break
            except Exception:
                if attempt == 2: raise
                time.sleep(2 ** attempt)
        rows = [(x.findtext("title",""), x.findtext("link",""), x.findtext("pubDate",""), x.findtext("source","")) for x in root.findall("./channel/item")]
        return key,start,now(),rows,None
    except Exception as exc:
        return key,start,now(),[],str(exc)
def recover_failed(db,run,groups,collector):
    failed=[row[0] for row in db.execute("SELECT group_id FROM scans WHERE run=? AND error IS NOT NULL",(run,))]
    recovered=0
    for key in failed:
        _,start,end,rows,error=collector((key,groups[key]))
        with db:
            db.execute("UPDATE scans SET started=?,ended=?,count=?,error=? WHERE run=? AND group_id=?",(start,end,len(rows),error,run,key))
            for title,url,date,source in rows:
                if not url.startswith("https://"): continue
                ident=hashlib.sha256(url.encode()).hexdigest()
                db.execute("INSERT OR IGNORE INTO candidates VALUES(?,?,?,?,?,?,?)",(ident,title,url,date,source,end,"DISCOVERED"))
                db.execute("INSERT OR IGNORE INTO candidate_groups VALUES(?,?)",(ident,key))
        recovered+=int(error is None)
    print(json.dumps({"failed_initial":len(failed),"recovered":recovered,"recovery_rate":recovered/len(failed) if failed else None}))
    return len(failed),recovered

def main():
    db = sqlite3.connect(ROOT / "ledger.sqlite")
    db.executescript("""CREATE TABLE IF NOT EXISTS scans(run TEXT, group_id TEXT, started TEXT, ended TEXT, count INTEGER, error TEXT, PRIMARY KEY(run,group_id));
    CREATE TABLE IF NOT EXISTS candidates(id TEXT PRIMARY KEY, title TEXT, url TEXT, reported TEXT, source TEXT, discovered TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS candidate_groups(id TEXT, group_id TEXT, PRIMARY KEY(id,group_id));""")
    run=now()
    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        for future in cf.as_completed([pool.submit(collect,item) for item in CONFIG["groups"].items()]):
            key,start,end,rows,error = future.result()
            with db:
                db.execute("INSERT INTO scans VALUES(?,?,?,?,?,?)",(run,key,start,end,len(rows),error))
                for title,url,date,source in rows:
                    if not url.startswith("https://"): continue
                    ident=hashlib.sha256(url.encode()).hexdigest()
                    db.execute("INSERT OR IGNORE INTO candidates VALUES(?,?,?,?,?,?,?)",(ident,title,url,date,source,end,"DISCOVERED"))
                    db.execute("INSERT OR IGNORE INTO candidate_groups VALUES(?,?)",(ident,key))
    recover_failed(db,run,CONFIG["groups"],collect)
    total,ok=db.execute("SELECT count(*),sum(error IS NULL) FROM scans WHERE run=?",(run,)).fetchone()
    print(json.dumps({"run":run,"planned":len(CONFIG["groups"]),"executed":total,"successful":ok,"coverage":ok/len(CONFIG["groups"]),"verified":None,"published":None}))
    state.initialize(db)
    db.commit()
    db.close()
    return 0 if ok==len(CONFIG["groups"]) else 1
if __name__=="__main__":
    raise SystemExit(main())
