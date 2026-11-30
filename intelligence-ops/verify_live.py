"""Read-only public-archive verification across production and preview hosts."""
import json
import urllib.error
import urllib.request
from pathlib import Path

BASES={
    "production":"https://ravenlong.com",
    "www":"https://www.ravenlong.com",
    "preview":"https://yolong.bournelong511.workers.dev",
}
HEADERS={
    "User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
    "Accept":"application/json,text/plain;q=0.8,*/*;q=0.2",
}
def check(base,event,lang):
    url=base+"/content/security-"+lang+".json"
    try:
        req=urllib.request.Request(url,headers=HEADERS)
        with urllib.request.urlopen(req,timeout=18) as response:
            if response.headers.get_content_type() not in ("application/json","text/plain"):
                return {"error":"Not a JSON response","content_type":response.headers.get_content_type()}
            raw=response.read(4_000_001)
        if len(raw)>4_000_000: return {"error":"Public archive exceeds 4MB probe limit"}
        archive=json.loads(raw)
        rows=[x for x in archive.get("events",[]) if x.get("slug")==event["slug"]]
        return {"visible":len(rows)==1 and rows[0]["date"]==event["date"] and rows[0]["title"]==event[lang]["title"],"matching_items":len(rows),"archive_total":archive.get("total")}
    except urllib.error.HTTPError as exc:
        return {"http_status":exc.code,"cf_mitigated":exc.headers.get("cf-mitigated"),"server":exc.headers.get("server")}
    except Exception as exc:
        return {"error":type(exc).__name__+": "+str(exc)[:150]}
def verify(event):
    details={host:{lang:check(base,event,lang) for lang in ("zh","en")} for host,base in BASES.items()}
    passed=lambda host:all(details[host][lang].get("visible") is True for lang in ("zh","en"))
    return {"slug":event["slug"],"checks":details,"published":any(passed(host) for host in BASES),"production_published":passed("production") or passed("www"),"preview_published":passed("preview")}
if __name__=="__main__":
    import sys
    result=verify(json.loads(Path(sys.argv[1]).read_text()))
    print(json.dumps(result,ensure_ascii=False))
    raise SystemExit(0 if result["published"] else 1)
