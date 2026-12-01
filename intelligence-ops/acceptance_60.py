"""Fail-closed evaluation of a single unattended production trial."""
import json,sys
from datetime import datetime,timedelta
def evaluate(plan,collection,editor,receipt,now):
    def dt(v): return datetime.fromisoformat(v.replace("Z","+00:00"))
    start=dt(plan["start"]); end=start+timedelta(minutes=60)
    def within(v):
        try:return start<=dt(v)<=end
        except (ValueError,TypeError,AttributeError):return False
    slugs=editor.get("submitted_slugs",[])
    checks={
      "collection":within(collection.get("observed_at")) and collection.get("collection_complete") is True and collection.get("planned")==collection.get("successful")==127,
      "editorial":editor.get("trial_id")==plan["trial_id"] and within(editor.get("started_at")) and within(editor.get("completed_at")) and editor.get("lease_confirmed") is True and bool(slugs) and len(slugs)==len(set(slugs)),
      "publication":bool(slugs) and within(receipt.get("observed_at")) and set(slugs)<=set(receipt.get("verified",[])) and not set(slugs)&set(receipt.get("pending",[])),
      "unattended":editor.get("manual_interventions")==0,
      "cost":editor.get("incremental_service_cost")==0,
      "chronology":False
    }
    try:checks["chronology"]=start<=dt(collection["observed_at"])<=dt(editor["started_at"])<=dt(editor["completed_at"])<=dt(receipt["observed_at"])<=end
    except (KeyError,ValueError,TypeError,AttributeError):pass
    # New formal trials must also satisfy the user's business targets. Legacy
    # plans remain historical records, never qualification for a new trial.
    if plan.get('schemaVersion')==2:
        from production_metrics import evaluate_targets
        checks.update(evaluate_targets(editor.get('measured',{}),editor.get('independentAudit',{})))
        checks['prerequisites']=all(plan.get('prerequisites',{}).get(k,{}).get('status')=='PASS' and plan['prerequisites'][k].get('evidence') for k in ('T01','T02','T03','T04'))
        checks['frozen_configuration']=bool(plan.get('frozenRevision')) and editor.get('frozenRevision')==plan['frozenRevision'] and editor.get('configurationUnchanged') is True
    return {"trial_id":plan["trial_id"],"deadline":end.isoformat(),"checks":checks,"status":"PASS" if all(checks.values()) else ("FAIL" if now>=end else "PENDING")}
if __name__=="__main__":
    from pathlib import Path
    inputs=[json.loads(Path(p).read_text()) for p in sys.argv[1:5]]
    import subprocess
    plan,collection,editor,receipt=inputs
    result=evaluate(*inputs,datetime.now().astimezone())
    def git(*args):return subprocess.check_output(["git",*args],text=True).strip()
    verified=False
    try:
        commits=editor["submission_commits"]
        slugs=editor["submitted_slugs"]
        revision=receipt["archive_revision"]
        start=datetime.fromisoformat(plan["start"].replace("Z","+00:00"))
        end=start+timedelta(minutes=60)
        assert isinstance(commits,list) and len(commits)==len(slugs) and bool(slugs)
        import re
        for slug,sha in zip(slugs,commits):
            assert re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",slug)
            assert re.fullmatch(r"[a-f0-9]{40}",sha)
            assert subprocess.run(["git","merge-base","--is-ancestor",sha,revision]).returncode==0
            stamp=datetime.fromisoformat(git("show","-s","--format=%cI",sha))
            assert start<=stamp<=end
            draft=json.loads(git("show",sha+":content/inbox/"+slug+".json"))
            assert draft["slug"]==slug
            assert "content/inbox/"+slug+".json" in git("diff-tree","--no-commit-id","--name-only","-r",sha).splitlines()
            for lang in ("zh","en"):
                records=json.loads(git("show",revision+":content/security-"+lang+".json"))["events"]
                matches=[r for r in records if r["slug"]==slug]
                assert len(matches)==1 and matches[0]["date"]==draft["date"] and matches[0]["title"]==draft[lang]["title"]
        verified=True
    except (KeyError,ValueError,TypeError,AssertionError,subprocess.CalledProcessError):pass
    result["checks"]["independent_commit_evidence"]=verified
    if not verified:
        result["status"]="FAIL" if datetime.now().astimezone()>=datetime.fromisoformat(result["deadline"]) else "PENDING"
    print(json.dumps(result,indent=2))
