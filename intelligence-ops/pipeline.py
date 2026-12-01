"""Scheduled collection-to-review integration. No production writes."""
import json, sqlite3, os, time
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlsplit
import ai, archive_index, source_fetch, state, free_budget, batch_editor
from outbox import prepare
from review import assess
from editorial_priority import classify
import update_guard,corroboration,preflight
ROOT=Path(__file__).resolve().parent
def main():
    db=sqlite3.connect(ROOT/"ledger.sqlite")
    state.initialize(db)
    db.execute("CREATE TABLE IF NOT EXISTS pipeline_receipts(id TEXT PRIMARY KEY, result TEXT)")
    db.execute('CREATE TABLE IF NOT EXISTS pipeline_retry(id TEXT PRIMARY KEY, attempts INTEGER NOT NULL, next_at REAL NOT NULL)')
    db.execute("CREATE TABLE IF NOT EXISTS source_evidence(id TEXT PRIMARY KEY, payload TEXT NOT NULL)")
    db.execute("CREATE TABLE IF NOT EXISTS reviewed_drafts(id TEXT PRIMARY KEY, payload TEXT NOT NULL, audit TEXT NOT NULL, source_url TEXT NOT NULL)")
    db.commit()
    index=archive_index.load()
    approved=set(json.loads((ROOT/"publisher-hosts.json").read_text()))
    db.execute("CREATE TABLE IF NOT EXISTS publisher_feed_dates(url TEXT PRIMARY KEY, published TEXT NOT NULL, feed_url TEXT NOT NULL, observed_at TEXT NOT NULL)")
    feed_dates={u:{"url":u,"published":d,"feed_url":f} for u,d,f in db.execute("SELECT url,published,feed_url FROM publisher_feed_dates")}
    results=[]
    deferred=0
    archived_skips=0
    # RSS aggregator URLs are not original evidence; leave them pending.
    rows=db.execute("SELECT c.id,c.url,c.title,c.reported,coalesce(r.attempts,0) FROM candidates c JOIN jobs j ON c.id=j.id LEFT JOIN pipeline_retry r ON c.id=r.id WHERE j.stage='DISCOVERED' AND coalesce(r.next_at,0)<=? AND coalesce(r.attempts,0)<5",(time.time(),)).fetchall()
    def priority(row):
        return classify(row[2])["score"]
    rows.sort(key=priority,reverse=True)
    batch=[]
    metadata={}
    def receipt(ident,attempts,result):
        with db:
            db.execute("INSERT OR REPLACE INTO pipeline_receipts VALUES(?,?)",(ident,json.dumps(result)))
            if result["status"]=="REVIEWED_SHADOW":
                db.execute("UPDATE jobs SET stage='REVIEWED' WHERE id=?",(ident,))
                db.execute("UPDATE candidates SET status='REVIEWED' WHERE id=?",(ident,))
            else:
                db.execute("INSERT OR REPLACE INTO pipeline_retry VALUES(?,?,?)",(ident,attempts+1,time.time()+min(86400,1800*2**attempts)))
        results.append(result)
    for ident,url,title,reported,attempts in rows:
        if urlsplit(url).hostname not in approved or priority((ident,url,title,reported,attempts))==0: continue
        if len(batch)>=2 or len(results)>=5: break
        try:
            if parsedate_to_datetime(reported).astimezone(timezone.utc)<datetime.now(timezone.utc)-timedelta(days=3): continue
        except (ValueError,TypeError): continue
        if free_budget.available_for_run()<2:
            deferred+=1
            break
        try:
            cached=db.execute("SELECT payload FROM source_evidence WHERE id=?",(ident,)).fetchone()
            record=json.loads(cached[0]) if cached else source_fetch.fetch(url,approved,feed_dates.get(url))
            if record.get("url")!=url: raise ValueError("Evidence URL mismatch")
            with db:
                db.execute("INSERT OR REPLACE INTO source_evidence VALUES(?,?)",(ident,json.dumps(record,ensure_ascii=False)))
            existing=preflight.archived_source(record,index)
            if existing:
                archived_skips+=1
                continue
            matches=archive_index.suggest(record["title"],[url],index,3)
            history=[{lang:index[lang][m["slug"]] for lang in ("zh","en")} for m in matches]
            leads=corroboration.suggest(db,ident,title,reported,url,approved)
            comparisons,comparison_failures=corroboration.fetch_leads(leads,approved,feed_dates)
            batch.append({"id":ident,"evidence":[record],"history":history,"corroboration_leads":leads,"comparison_articles":comparisons,"comparison_failures":comparison_failures})
            metadata[ident]=(url,attempts,record)
        except Exception as exc:
            receipt(ident,attempts,{"id":ident,"status":"BLOCKED","error":str(exc)[:500]})
    if batch:
        try:
            processed=batch_editor.process(batch)
        except free_budget.BudgetExhausted:
            deferred+=len(batch)
            processed={}
        except Exception as exc:
            processed={}
            for ident,(url,attempts,record) in metadata.items():
                receipt(ident,attempts,{"id":ident,"status":"BLOCKED","error":str(exc)[:500]})
        for ident,item in processed.items():
            url,attempts,record=metadata[ident]
            draft,audit=item["event"],item["audit"]
            try:
                if draft.get("blocked"): raise ValueError("Analysis blocked: "+str(draft.get("reason","unspecified"))[:300])
                date=record.get("updated_date") or record["reported_date"]
                draft,allowed_urls=update_guard.merge_sources(draft,index,[url])
                path=prepare(draft,audit,allowed_urls,ROOT/"staging-outbox",expected_report_date=date)
                with db:
                    db.execute("INSERT OR REPLACE INTO reviewed_drafts VALUES(?,?,?,?)",(ident,json.dumps(draft,ensure_ascii=False),json.dumps(audit,ensure_ascii=False),url))
                result={"id":ident,"status":"REVIEWED_SHADOW","slug":draft["slug"],"file":path.name}
            except Exception as exc:
                result={"id":ident,"status":"BLOCKED","error":str(exc)[:500],"audit":audit}
            receipt(ident,attempts,result)
    output={"candidates":len(rows),"eligible_original_urls":sum(urlsplit(u).hostname in approved for _,u,_,_,_ in rows),"results":results,"quota_deferred":deferred,"archived_source_skips":archived_skips,"remaining_ai_requests":free_budget.remaining(),"available_for_run":free_budget.available_for_run(),"production_writes":0}
    (ROOT/"pipeline-status.json").write_text(json.dumps(output,ensure_ascii=False,indent=2))
    print(json.dumps(output,ensure_ascii=False))
    if results and not any(x["status"]=="REVIEWED_SHADOW" for x in results):
        raise SystemExit("Business gate: all attempted candidates blocked")
if __name__=="__main__": main()
