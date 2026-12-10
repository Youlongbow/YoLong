"""Verify changed archive entries against live production; read-only."""
import json,subprocess,time,os,hashlib
from datetime import datetime,timezone
from pathlib import Path
import verify_live
ROOT=Path(__file__).resolve().parent.parent
def load(rev,lang):
    return {x["slug"]:x for x in json.loads(subprocess.check_output(["git","show",rev+":content/security-"+lang+".json"],cwd=ROOT))["events"]}
def content_digest(archives,slug):
    return hashlib.sha256(json.dumps({l:archives[l].get(slug) for l in ('zh','en')},sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()

def carry_evidence(history,current,archives,revision_loader,run_id,observed_at):
    """Carry evidence only while the exact bilingual archive content is unchanged."""
    records={};versions={}
    for receipt in sorted(history,key=lambda r:r.get('observed_at','')):
        for original in receipt.get('accepted_records',[]):
            row=dict(original);slug=row.get('slug')
            if not slug or any(slug not in archives[l] for l in ('zh','en')):continue
            digest=row.get('content_digest')
            if not digest:
                revision=receipt.get('archive_revision')
                if not revision:continue
                if revision not in versions:versions[revision]=revision_loader(revision)
                digest=content_digest(versions[revision],slug)
            if digest==content_digest(archives,slug):
                records[slug]={**row,'content_digest':digest,'accepted_run_id':row.get('accepted_run_id') or receipt.get('run_id'),'accepted_at':row.get('accepted_at') or receipt.get('observed_at')}
    for row in current:
        slug=row['slug']
        records[slug]={**row,'content_digest':content_digest(archives,slug),'accepted_run_id':run_id,'accepted_at':observed_at}
    return list(records.values())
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
    # Preserve the archive commit even when the public site has not deployed;
    # a single bounded check produces a precise pending-publication receipt.
    # A long Cloudflare outage must not monopolize the bilingual publisher lock.
    deadline=time.monotonic()+min(30,max(0,int(os.environ.get('RAVEN_RECEIPT_WAIT_SECONDS','20'))))
    while True:
        archives={}
        for s,event in list(pending.items()):
            result=verify_live.verify(event,archives)
            results[s]=result
            if result["production_published"] and result["preview_published"]: del pending[s]
        if not pending or time.monotonic()>=deadline: break
        time.sleep(min(5,max(0,deadline-time.monotonic())))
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
    history=[previous]
    if state_path and (state_path.parent/'runs').exists():
        history.extend(json.loads(p.read_text()) for p in (state_path.parent/'runs').glob('*.json'))
    report['accepted_records']=carry_evidence(history,metrics.get('acceptedRecords',[]),new,lambda rev:{l:load(rev,l) for l in ('zh','en')},metadata['run_id'],metadata['observed_at'])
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
