"""Verify changed archive entries against live production; read-only."""
import json,subprocess,time,os
from datetime import datetime,timezone
from pathlib import Path
import verify_live
ROOT=Path(__file__).resolve().parent.parent
def load(rev,lang):
    return {x["slug"]:x for x in json.loads(subprocess.check_output(["git","show",rev+":content/security-"+lang+".json"],cwd=ROOT))["events"]}
def main():
    import sys
    baseline=sys.argv[1] if len(sys.argv)>1 else "HEAD^"
    old={l:load(baseline,l) for l in ("zh","en")}
    new={l:load("HEAD",l) for l in ("zh","en")}
    state_path=Path(sys.argv[2]) if len(sys.argv)>2 else None
    previous=json.loads(state_path.read_text()) if state_path and state_path.exists() else {"pending":[]}
    slugs=sorted({s for l in ("zh","en") for s,r in new[l].items() if old[l].get(s)!=r}|set(previous["pending"])|set(previous.get("candidate_mismatches",[])))
    if any(s not in new["en"] or s not in new["zh"] for s in slugs):
        raise ValueError("Pending publication missing from bilingual archive")
    # A rolling history baseline recovers missed verification even if the prior runner died.
    pending={s:{"slug":s,"date":new["en"][s]["date"],**{l:new[l][s] for l in ("zh","en")}} for s in slugs}
    results={}
    for attempt in range(3):
        archives={}
        for s,event in list(pending.items()):
            result=verify_live.verify(event,archives)
            results[s]=result
            if result["production_published"] and result["preview_published"]: del pending[s]
        if not pending: break
        if attempt<2: time.sleep(30)
    candidate_trace={}
    for s in slugs:
        zh_ids=set(new["zh"][s].get("candidateIds",[]))
        en_ids=set(new["en"][s].get("candidateIds",[]))
        candidate_trace[s]={"candidate_ids":sorted(zh_ids & en_ids),"bilingual_ids_match":zh_ids==en_ids,"publication_verified":s not in pending}
    mismatches=sorted(s for s,v in candidate_trace.items() if not v["bilingual_ids_match"])
    report={"candidate_trace":candidate_trace,"candidate_mismatches":mismatches,"baseline":baseline,"changed":len(slugs),"verified":len(slugs)-len(pending),"pending":sorted(pending),"results":results}
    (ROOT/"intelligence-ops/publication-receipt.json").write_text(json.dumps(report,ensure_ascii=False))
    metadata={"observed_at":datetime.now(timezone.utc).isoformat(),"run_id":os.environ.get('GITHUB_RUN_ID'),"attempt":os.environ.get('GITHUB_RUN_ATTEMPT'),"recovery_id":os.environ.get('RECOVERY_ID') or None,"failed_run_id":os.environ.get('FAILED_RUN_ID') or None,"archive_revision":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()}
    metrics_path=ROOT/'intelligence-ops/publisher-metrics.json'
    metrics=json.loads(metrics_path.read_text()) if metrics_path.exists() else {}
    report.update(metadata)
    report['accepted_records']=metrics.get('acceptedRecords',[])
    (ROOT/"intelligence-ops/publication-receipt.json").write_text(json.dumps(report,ensure_ascii=False))
    if state_path:
        state={**metadata,"pending":sorted(pending),"candidate_trace":candidate_trace,"candidate_mismatches":mismatches,"verified":sorted(set(slugs)-set(pending)),"accepted_records":report['accepted_records']}
        state_path.write_text(json.dumps(state,sort_keys=True))
        if metadata['run_id']:
            runs=state_path.parent/'runs';runs.mkdir(exist_ok=True)
            (runs/(metadata['run_id']+'-'+str(metadata['attempt'])+'.json')).write_text(json.dumps(state,sort_keys=True))
    print(json.dumps(report,ensure_ascii=False))
    return int(bool(pending or mismatches))
if __name__=="__main__": raise SystemExit(main())
