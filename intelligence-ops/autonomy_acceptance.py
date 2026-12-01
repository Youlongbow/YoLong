"""Evaluate rolling completed delivery slots using production receipts only."""
from datetime import timedelta,timezone
def evaluate(receipts,now,days=30):
    if not isinstance(days,int) or not 1<=days<=365: raise ValueError("Invalid window")
    now=now.astimezone(timezone.utc)
    latest=now.replace(hour=12 if now.hour>=12 else 0,minute=0,second=0,microsecond=0)
    if latest+timedelta(hours=1)>now: latest-=timedelta(hours=12)
    slots=[(latest-timedelta(hours=12*i)).isoformat() for i in reversed(range(days*2))]
    by_slot={}
    for r in receipts:
        if r.get("mode")!="production" or r.get("trigger") not in ("schedule","recovery"): continue
        if r.get("slot") in slots: by_slot.setdefault(r["slot"],[]).append(r)
    passed=[]
    missing=[]
    for slot in slots:
        valid=any(all(r.get(k) is True for k in ("collection_complete","editorial_complete","publication_verified","zero_incremental_cost_verified")) for r in by_slot.get(slot,[]))
        (passed if valid else missing).append(slot)
    return {"expected_slots":len(slots),"passed_slots":len(passed),"missing_or_failed":missing,"delivery_rate":len(passed)/len(slots),"accepted":not missing}
