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
    "Cache-Control":"no-cache",
}
def check(base,event,lang,archives=None):
    url=base+"/content/security-"+lang+".json"
    try:
        if archives is not None and url in archives:
            archive=archives[url]
            if isinstance(archive,Exception): raise archive
        else:
            try:archive=fetch_archive(url)
            except Exception as exc:
                if archives is not None:archives[url]=exc
                raise
            if archives is not None: archives[url]=archive
        rows=[x for x in archive.get("events",[]) if x.get("slug")==event["slug"]]
        fields=('slug','date','title','summary','body','eventDate','sourceUrls','candidateIds')
        matches=len(rows)==1 and all(rows[0].get(k)==event[lang].get(k) for k in fields)
        return {"visible":matches,"matching_items":len(rows),"archive_total":archive.get("total")}
    except Exception as exc:
        return {"error":type(exc).__name__+": "+str(exc)[:150]}

def fetch_archive(url):
        req=urllib.request.Request(url,headers=HEADERS)
        with urllib.request.urlopen(req,timeout=18) as response:
            if response.headers.get_content_type() not in ("application/json","text/plain"):
                return {"error":"Not a JSON response","content_type":response.headers.get_content_type()}
            raw=response.read(4_000_001)
        if len(raw)>4_000_000: return {"error":"Public archive exceeds 4MB probe limit"}
        archive=json.loads(raw)
        return archive
def verify(event,archives=None):
    details={host:{lang:check(base,event,lang,archives) for lang in ("zh","en")} for host,base in BASES.items()}
    passed=lambda host:all(details[host][lang].get("visible") is True for lang in ("zh","en"))
    return {"slug":event["slug"],"checks":details,"published":any(passed(host) for host in BASES),"production_published":passed("production") or passed("www"),"preview_published":passed("preview")}
if __name__=="__main__":
    import sys
    result=verify(json.loads(Path(sys.argv[1]).read_text()))
    print(json.dumps(result,ensure_ascii=False))
    raise SystemExit(0 if result["published"] else 1)
