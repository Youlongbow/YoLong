"""Process evidence-backed candidates into a private staging outbox."""
import json
import sqlite3
from pathlib import Path
import state
import evidence
import archive_index
import ai
from outbox import prepare
ROOT=Path(__file__).resolve().parent
def initialize(db):
    state.initialize(db)
    evidence.initialize(db)
    db.execute("CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY,payload TEXT NOT NULL)")
    db.commit()
def sources(db,ident):
    return [json.loads(r[0]) for r in db.execute("SELECT payload FROM evidence WHERE candidate_id=?",(ident,))]
def process(db,stage,index):
    job=state.claim(db,stage,ttl=600)
    if not job: return False
    ident,token=job
    try:
        records=sources(db,ident)
        if not records: raise ValueError("No original-source evidence")
        urls=[r["url"] for r in records]
        title=records[0]["title"]
        matches=archive_index.suggest(title,urls,index)
        history=[{lang:index[lang][m["slug"]] for lang in ("zh","en")} for m in matches]
        if stage=="VERIFIED":
            draft=ai.analyse(records,history)
            if draft.get("blocked"): raise ValueError(draft.get("reason","Analysis blocked"))
            with db:
                db.execute("INSERT OR REPLACE INTO drafts VALUES(?,?)",(ident,json.dumps(draft,ensure_ascii=False)))
            state.advance(db,ident,token,stage,"draft:"+ident)
        elif stage=="ANALYSED":
            draft=json.loads(db.execute("SELECT payload FROM drafts WHERE id=?",(ident,)).fetchone()[0])
            audit=ai.review(draft,records,history)
            historical=index["en"].get(draft.get("slug"))
            if historical:
                original=historical.get("eventDate",historical["date"])
                if any(draft.get(lang,{}).get("eventDate")!=original for lang in ("zh","en")): raise ValueError("Original event date changed")
                if draft["date"]<=historical["date"]: raise ValueError("No newer reporting date")
                for lang in ("zh","en"):
                    if not set(index[lang][draft["slug"]].get("sourceUrls",[]))<=set(draft[lang].get("sourceUrls",[])): raise ValueError("Historical sources missing")
            allowed=urls+[u for h in history for lang in ("zh","en") for u in h[lang].get("sourceUrls",[])]
            path=prepare(draft,audit,allowed,ROOT/"staging-outbox")
            state.advance(db,ident,token,stage,str(path))
        else: raise ValueError("Unsupported processing stage")
    except Exception as exc:
        state.fail(db,ident,token,type(exc).__name__+": "+str(exc))
    return True
def main():
    import os
    if not os.environ.get("RAVEN_AI_API_KEY") or not os.environ.get("RAVEN_AI_MODEL"): raise SystemExit("AI credentials not configured")
    index=archive_index.load()
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        initialize(db)
        for stage in ("VERIFIED","ANALYSED"):
            for _ in range(20):
                if not process(db,stage,index): break
if __name__=="__main__": main()
