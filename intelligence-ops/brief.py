"""Generate an evidence-based local operational brief; no fabricated delivery receipt."""
import json
import sqlite3
from pathlib import Path
from metrics import report
ROOT=Path(__file__).resolve().parent
def main():
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        metrics=report(db)
        jobs=db.execute("SELECT stage,count(*) FROM jobs GROUP BY stage").fetchall()
        failures=db.execute("SELECT id,stage,error FROM jobs WHERE error IS NOT NULL ORDER BY id LIMIT 100").fetchall()
    result={"metrics":metrics,"stages":dict(jobs),"failures":[dict(id=i,stage=s,error=e) for i,s,e in failures],"reviewed_drafts":[json.loads(p.read_text()) for p in sorted((ROOT/"staging-outbox").glob("*.json"))],"delivery_receipt":None}
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=="__main__": main()
