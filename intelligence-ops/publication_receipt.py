"""Verify changed archive entries against live production; read-only."""
import json,subprocess,time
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
    slugs=sorted({s for l in ("zh","en") for s,r in new[l].items() if old[l].get(s)!=r}|set(previous["pending"]))
    if any(s not in new["en"] or s not in new["zh"] for s in slugs):
        raise ValueError("Pending publication missing from bilingual archive")
    # A rolling history baseline recovers missed verification even if the prior runner died.
    pending={s:{"slug":s,"date":new["en"][s]["date"],**{l:new[l][s] for l in ("zh","en")}} for s in slugs}
    results={}
    for attempt in range(3):
        for s,event in list(pending.items()):
            result=verify_live.verify(event)
            results[s]=result
            if result["production_published"] and result["preview_published"]: del pending[s]
        if not pending: break
        if attempt<2: time.sleep(30)
    report={"baseline":baseline,"changed":len(slugs),"verified":len(slugs)-len(pending),"pending":sorted(pending),"results":results}
    (ROOT/"intelligence-ops/publication-receipt.json").write_text(json.dumps(report,ensure_ascii=False))
    if state_path:
        state_path.write_text(json.dumps({"observed_at":datetime.now(timezone.utc).isoformat(),"pending":sorted(pending),"verified":sorted(set(slugs)-set(pending)),"archive_revision":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()},sort_keys=True))
    print(json.dumps(report,ensure_ascii=False))
    return int(bool(pending))
if __name__=="__main__": raise SystemExit(main())
