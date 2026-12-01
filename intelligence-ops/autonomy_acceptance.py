"""Evaluate actual autonomous delivery receipts; missing evidence is not a pass."""
from datetime import datetime,timedelta,timezone
def evaluate(receipts,now,days=30):
    now=now.astimezone(timezone.utc)
    slots=[]
    for offset in range(days):
        day=(now-timedelta(days=offset)).date()
        for hour in (0,12):
            slot=datetime(day.year,day.month,day.day,hour,tzinfo=timezone.utc)
            if slot+timedelta(hours=1)<=now: slots.append(slot.isoformat())
    by_slot={r["slot"]:r for r in receipts}
    passed=[]
    missing=[]
    for slot in sorted(slots):
        r=by_slot.get(slot)
        if r and r.get("collection_complete") is True and r.get("editorial_complete") is True and r.get("publication_verified") is True and r.get("zero_incremental_cost_verified") is True:
            passed.append(slot)
        else: missing.append(slot)
    return {"expected_slots":len(slots),"passed_slots":len(passed),"missing_or_failed":missing,"delivery_rate":len(passed)/len(slots) if slots else None,"accepted":len(slots)==days*2 and not missing}
