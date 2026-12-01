"""Detect missed scheduled collection runs; never equate collection with delivery."""
from datetime import datetime,timezone,timedelta
def inspect(runs,now):
    now=now.astimezone(timezone.utc)
    slot=now.replace(hour=12 if now.hour>=12 else 0,minute=0,second=0,microsecond=0)
    if now-slot<timedelta(minutes=90): slot-=timedelta(hours=12)
    relevant=[r for r in runs if r.get("event") in ("schedule","workflow_dispatch") and slot<=datetime.fromisoformat(r["created_at"].replace("Z","+00:00"))<slot+timedelta(hours=12)]
    active=any(r["status"] in ("queued","in_progress","waiting","requested","pending") for r in relevant)
    recovery_attempted=any(r.get("event")=="workflow_dispatch" for r in relevant)
    success=any(r["status"]=="completed" and r.get("conclusion")=="success" for r in relevant)
    active_runs=[r for r in relevant if r["status"] in ("queued","in_progress","waiting","requested","pending")]
    overdue=[r.get("id") for r in active_runs if now-datetime.fromisoformat(r["created_at"].replace("Z","+00:00"))>=timedelta(minutes=90)]
    failures=[{"run_id":r.get("id"),"conclusion":r.get("conclusion")} for r in relevant if r["status"]=="completed" and r.get("conclusion")!="success"]
    diagnosis=("overdue_active" if overdue else "active" if active else "workflow_success" if success else "recovery_exhausted" if recovery_attempted else "collection_failed" if failures else "schedule_missing")
    return {"diagnosis":diagnosis,"failed_runs":failures,"recovery_attempt_count":sum(r.get("event")=="workflow_dispatch" for r in relevant),"overdue_run_ids":overdue,"timeout_detected":bool(overdue),"slot":slot.isoformat(),"active":active,"collection_workflow_success":success,"recovery_attempted":recovery_attempted,"recovery_needed":not active and not success and not recovery_attempted,"delivery_verified":False}

def inspect_publisher(runs,now):
    """Recommend at most one recovery after a recent failed publication."""
    now=now.astimezone(timezone.utc)
    recent=[r for r in runs if timedelta(0)<=now-datetime.fromisoformat(r["created_at"].replace("Z","+00:00"))<=timedelta(hours=6)]
    recent.sort(key=lambda r:r["created_at"],reverse=True)
    active=any(r["status"]!="completed" for r in recent)
    latest=next((r for r in recent if r["status"]=="completed"),None)
    failed=bool(latest and latest.get("conclusion") in ("failure","timed_out"))
    cooldown=bool(latest and now-datetime.fromisoformat((latest.get("updated_at") or latest["created_at"]).replace("Z","+00:00"))<timedelta(minutes=15))
    attempted=bool(latest and latest.get("event")=="workflow_dispatch")
    return {"active":active,"latest_run_id":latest.get("id") if latest else None,"failed":failed,"cooldown":cooldown,"recovery_attempted":attempted,"recovery_needed":failed and not active and not cooldown and not attempted}

def assess_recovery(record,runs,receipt=None):
    """Separate dispatch, execution and independently verified delivery."""
    if not record.get("dispatch_accepted"):
        return {"status":"not_dispatched","completion_verified":False}
    failed_id=record.get("failed_run_id")
    original=next((r for r in runs if r.get("id")==failed_id),None)
    if not original:
        return {"status":"original_run_unavailable","completion_verified":False}
    recovery_id=record.get("recovery_id")
    if not recovery_id:
        return {"status":"recovery_id_missing","completion_verified":False}
    expected=f"RAVEN recovery {recovery_id} failed {failed_id}"
    candidates=[r for r in runs if r.get("event")=="workflow_dispatch" and r.get("display_title")==expected and r["created_at"]>original["created_at"]]
    if len(candidates)!=1:
        return {"status":"recovery_run_unresolved","completion_verified":False}
    run=candidates[0]
    result={"recovery_run_id":run.get("id"),"completion_verified":False}
    if run["status"]!="completed":
        return {**result,"status":"running"}
    if run.get("conclusion")!="success":
        return {**result,"status":"recovery_failed"}
    # A successful workflow is not evidence of live delivery.
    return {**result,"status":"workflow_success_delivery_unverified"}
