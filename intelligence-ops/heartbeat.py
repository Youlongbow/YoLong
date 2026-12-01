"""Operational heartbeat; records observed execution, not inferred delivery."""
import json,os,sqlite3
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def main():
    now=datetime.now(timezone.utc)
    def read(name):
        p=ROOT/name
        return json.loads(p.read_text()) if p.exists() else {}
    pipeline=read("pipeline-status.json")
    handoff=read("handoff-status.json")
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        run=db.execute("SELECT max(run) FROM scans").fetchone()[0]
        executed,ok=db.execute("SELECT count(*),sum(error IS NULL) FROM scans WHERE run=?",(run,)).fetchone()
    planned=len(json.loads((ROOT/"config.json").read_text())["groups"])
    current=os.environ.get("RAVEN_COLLECT_OUTCOME")=="success"
    if not current:
        executed,ok=0,0
    report={"collect_outcome":os.environ.get("RAVEN_COLLECT_OUTCOME"),"observed_at":now.isoformat(),"run_id":os.environ.get("GITHUB_RUN_ID"),"trigger":os.environ.get("GITHUB_EVENT_NAME"),"collection_complete":current and executed==planned and ok==planned,"scan_run":run,"planned":planned,"executed":executed,"successful":ok,"reviewed":sum(x.get("status")=="REVIEWED_SHADOW" for x in pipeline.get("results",[])),"quota_deferred":pipeline.get("quota_deferred"),"isolated_verified":handoff.get("verified"),"editorial_complete":False,"publication_verified":False,"zero_incremental_cost_verified":None,"mode":"shadow"}
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        new_rows=db.execute("SELECT id,url,reported FROM candidates WHERE discovered>=?",(run,)).fetchall() if current else []
    from source_resolver import canonical
    valid={}
    from email.utils import parsedate_to_datetime
    for ident,url,reported in new_rows:
        try:
            try:published=datetime.fromisoformat(reported.replace('Z','+00:00'))
            except ValueError:published=parsedate_to_datetime(reported)
            if published.tzinfo is None:continue
            if 0<=(now-published).total_seconds()<=72*3600:valid[canonical(url)]=ident[:24]
        except (ValueError,TypeError):continue
    report['new_candidate_ids']=sorted(valid.values())
    report['new_candidate_count']=len(valid)
    report['effective_candidate_count']=None
    report['effective_candidate_note']='Relevance requires editorial triage; new valid RSS candidates are counted separately.'
    trial_id=os.environ.get("RAVEN_TRIAL_ID")
    end=os.environ.get("RAVEN_TRIAL_END")
    report["trial_id"]=trial_id
    report["requested_mode"]="production" if trial_id else "routine"
    report["trial_window_complete"]=now < datetime.fromisoformat(end) if end else None
    (ROOT/"heartbeat.json").write_text(json.dumps(report,sort_keys=True))
    print(json.dumps(report))
if __name__=="__main__": main()
