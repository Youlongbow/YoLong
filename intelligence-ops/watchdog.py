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
