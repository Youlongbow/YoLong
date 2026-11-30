"""Read-only public archive verification for a reviewed event."""
import json
import urllib.request
from pathlib import Path
BASE="https://yolong.bournelong511.workers.dev"
def verify(event):
    result={}
    for lang in ("zh","en"):
        url=BASE+"/content/security-"+lang+".json"
        try:
            with urllib.request.urlopen(url,timeout=25) as r:
                data=json.load(r)
            rows=[x for x in data["events"] if x["slug"]==event["slug"]]
            result[lang]=len(rows)==1 and rows[0]["date"]==event["date"] and rows[0]["title"]==event[lang]["title"]
        except Exception as exc: result[lang]={"error":str(exc)}
    return {"slug":event["slug"],"checks":result,"published":all(v is True for v in result.values())}
if __name__=="__main__":
    import sys
    result=verify(json.loads(Path(sys.argv[1]).read_text()))
    print(json.dumps(result,ensure_ascii=False))
    raise SystemExit(0 if result["published"] else 1)
