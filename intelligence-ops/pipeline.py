"""Scheduled collection-to-review integration. No production writes."""
import json, sqlite3, os
from pathlib import Path
from urllib.parse import urlsplit
import ai, archive_index, source_fetch, state
from outbox import prepare
from review import assess
ROOT=Path(__file__).resolve().parent
def main():
    db=sqlite3.connect(ROOT/"ledger.sqlite")
    state.initialize(db)
    db.execute("CREATE TABLE IF NOT EXISTS pipeline_receipts(id TEXT PRIMARY KEY, result TEXT)")
    db.commit()
    index=archive_index.load()
    approved=set(json.loads((ROOT/"publisher-hosts.json").read_text()))
    results=[]
    # RSS aggregator URLs are not original evidence; leave them pending.
    rows=db.execute("SELECT c.id,c.url FROM candidates c JOIN jobs j ON c.id=j.id WHERE j.stage='DISCOVERED' ORDER BY c.discovered DESC").fetchall()
    for ident,url in rows:
        if urlsplit(url).hostname not in approved: continue
        if len(results)>=2: break
        try:
            record=source_fetch.fetch(url,approved)
            matches=archive_index.suggest(record["title"],[url],index,3)
            history=[{lang:index[lang][m["slug"]] for lang in ("zh","en")} for m in matches]
            draft=ai.analyse([record],history)
            if draft.get("blocked"): raise ValueError("Analysis blocked")
            audit=ai.review(draft,[record],history)
            date=record.get("updated_date") or record["reported_date"]
            check=assess(draft,audit.get("scores",{}),[url],"ai-review",expected_report_date=date)
            if not (check["passed"] and audit.get("factual_pass") is True and audit.get("duplicate_pass") is True):
                draft=ai.revise(draft,[record],history,audit.get("issues",[])+check["errors"])
                audit=ai.review(draft,[record],history)
            path=prepare(draft,audit,[url],ROOT/"staging-outbox",expected_report_date=date)
            result={"id":ident,"status":"REVIEWED_SHADOW","slug":draft["slug"],"file":path.name}
        except Exception as exc:
            result={"id":ident,"status":"BLOCKED","error":str(exc)[:500]}
        with db:
            db.execute("INSERT OR REPLACE INTO pipeline_receipts VALUES(?,?)",(ident,json.dumps(result)))
        results.append(result)
    output={"candidates":len(rows),"eligible_original_urls":sum(urlsplit(u).hostname in approved for _,u in rows),"results":results,"production_writes":0}
    (ROOT/"pipeline-status.json").write_text(json.dumps(output,ensure_ascii=False,indent=2))
    print(json.dumps(output,ensure_ascii=False))
if __name__=="__main__": main()
