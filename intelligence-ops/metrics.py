import json
import sqlite3
from pathlib import Path
def report(db):
    run=db.execute("SELECT max(run) FROM scans").fetchone()[0]
    rows=db.execute("SELECT group_id,count,error FROM scans WHERE run=? ORDER BY group_id",(run,)).fetchall()
    planned=len(json.loads(Path(__file__).with_name("config.json").read_text())["groups"])
    ok=sum(error is None for _,_,error in rows)
    return {"run":run,"planned":planned,"executed":len(rows),"successful":ok,"execution_rate":len(rows)/planned,"successful_query_rate":ok/planned,"raw_results":sum(n for _,n,_ in rows),"failed_groups":[{"group":g,"error":e} for g,_,e in rows if e is not None],"candidate_status":dict(db.execute("SELECT status,count(*) FROM candidates GROUP BY status")),"independent_discovery_recall":None,"delivery_rate":None,"publication_rate":None,"overall_score":None}
if __name__=="__main__":
    with sqlite3.connect(Path(__file__).with_name("ledger.sqlite")) as db:
        print(json.dumps(report(db),ensure_ascii=False,indent=2))
