"""Export public candidate metadata for the single ChatGPT editorial queue."""
import json,sqlite3,hashlib,os
from pathlib import Path
from urllib.parse import urlsplit
from email.utils import parsedate_to_datetime
from datetime import datetime,timezone,timedelta
from source_resolver import resolve
ROOT=Path(__file__).resolve().parent
def export(db,now):
    rows=[]
    for title,url,reported,source in db.execute("SELECT title,url,reported,source FROM candidates"):
        u=urlsplit(url)
        if u.scheme!="https" or not u.hostname or u.username or u.password or u.fragment: continue
        try:
            try: date=datetime.fromisoformat(reported.replace("Z","+00:00"))
            except ValueError: date=parsedate_to_datetime(reported)
            if date.tzinfo is None: continue
            if not now-timedelta(days=3)<=date<=now+timedelta(hours=1): continue
        except (ValueError,TypeError): continue
        rows.append({"id":hashlib.sha256(url.encode()).hexdigest()[:24],"title":title[:500],"discoveryUrl":url,"source":source[:200],"published":date.isoformat(),"query":"global-127","sourceResolution":resolve(url)})
    return sorted(rows,key=lambda r:(r["published"],r["id"]),reverse=True)
if __name__=="__main__":
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        rows=export(db,datetime.now(timezone.utc))
    (ROOT/"editor-handoff.json").write_text(json.dumps(rows,ensure_ascii=False))
    raw=(ROOT/"editor-handoff.json").read_bytes()
    manifest={"run_id":os.environ.get("GITHUB_RUN_ID"),"attempt":os.environ.get("GITHUB_RUN_ATTEMPT"),"count":len(rows),"sha256":hashlib.sha256(raw).hexdigest()}
    (ROOT/"handoff-manifest.json").write_text(json.dumps(manifest))
    print(json.dumps({"handoff_candidates":len(rows)}))
