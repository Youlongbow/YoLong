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
    urls=[u for (u,) in rows if urlsplit(u).hostname in approved][:100]
    def probe(url):
        try:
            record=source_fetch.fetch(url,approved)
            return {"url":url,"ok":True,"reported_date":record["reported_date"]}
        except Exception as exc:
            return {"url":url,"ok":False,"error":str(exc)[:300]}
    with ThreadPoolExecutor(max_workers=4) as pool:
        results=list(pool.map(probe,urls))
    passed=sum(r["ok"] for r in results)
    report={"sample":len(results),"success":passed,"rate":passed/len(results) if results else None,"acceptance":len(results)>=100 and passed/len(results)>=.95,"results":results}
    (ROOT/"source-audit.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False))
if __name__=="__main__": main()
