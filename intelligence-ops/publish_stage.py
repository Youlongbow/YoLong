"""Revalidate reviewed ledger entries before isolated inbox handoff."""
import argparse,json,sqlite3,re
from pathlib import Path
from outbox import prepare
import archive_index,update_guard
ROOT=Path(__file__).resolve().parent
def handoff(db,slug,destination,index):
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",slug): raise ValueError("Invalid slug")
    rows=db.execute("SELECT d.payload,d.audit,d.source_url,e.payload FROM reviewed_drafts d JOIN jobs j ON j.id=d.id JOIN source_evidence e ON e.id=d.id WHERE j.stage='REVIEWED'").fetchall()
    matches=[r for r in rows if json.loads(r[0]).get("slug")==slug]
    if len(matches)!=1: raise ValueError("Unique reviewed ledger entry required")
    payload,audit,url,evidence=matches[0]
    record=json.loads(evidence)
    if record["url"]!=url: raise ValueError("Evidence URL mismatch")
    event,allowed=update_guard.merge_sources(json.loads(payload),index,[url])
    return prepare(event,json.loads(audit),allowed,destination,expected_report_date=record.get("updated_date") or record["reported_date"])
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("slug")
    parser.add_argument("--approve",action="store_true")
    parser.add_argument("--destination",type=Path,default=ROOT/"handoff-test")
    args=parser.parse_args()
    if not args.approve: raise SystemExit("Explicit approval required")
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        target=handoff(db,args.slug,args.destination,archive_index.load())
    print(json.dumps({"slug":args.slug,"local_inbox":str(target),"submitted":False}))
if __name__=="__main__": main()
