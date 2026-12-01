"""Reconstruct reviewed outbox from persisted evidence and audit; isolated only."""
import json, sqlite3
from pathlib import Path
from outbox import prepare
import archive_index,update_guard
ROOT=Path(__file__).resolve().parent
def recover(db,destination):
    rows=db.execute("SELECT d.id,d.payload,d.audit,d.source_url,e.payload FROM reviewed_drafts d JOIN source_evidence e ON e.id=d.id JOIN jobs j ON j.id=d.id WHERE j.stage='REVIEWED'").fetchall()
    results=[]
    index=archive_index.load()
    for ident,payload,audit,url,evidence in rows:
        try:
            record=json.loads(evidence)
            if record["url"]!=url: raise ValueError("Evidence URL mismatch")
            event,allowed=update_guard.merge_sources(json.loads(payload),index,[url])
            path=prepare(event,json.loads(audit),allowed,destination,expected_report_date=record.get("updated_date") or record["reported_date"])
            results.append({"id":ident,"file":path.name,"ok":True})
        except Exception as exc:
            results.append({"id":ident,"ok":False,"error":str(exc)[:300]})
    return results
if __name__=="__main__":
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        results=recover(db,ROOT/"staging-outbox")
    print(json.dumps({"recovery":results},ensure_ascii=False))
    if any(not r["ok"] for r in results): raise SystemExit(1)
