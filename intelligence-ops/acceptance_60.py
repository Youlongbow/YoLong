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
    return {"trial_id":plan["trial_id"],"deadline":end.isoformat(),"checks":checks,"status":"PASS" if all(checks.values()) else ("FAIL" if now>=end else "PENDING")}
if __name__=="__main__":
    from pathlib import Path
    inputs=[json.loads(Path(p).read_text()) for p in sys.argv[1:5]]
    print(json.dumps(evaluate(*inputs,datetime.now().astimezone()),indent=2))
