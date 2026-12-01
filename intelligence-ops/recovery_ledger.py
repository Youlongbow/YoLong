"""Cross-cycle recovery ledger. Dispatch intent is persisted before API mutation."""
from datetime import datetime,timezone,timedelta

def reconcile(record,runs,receipts):
    expected=f"RAVEN recovery {record['recovery_id']} failed {record['failed_run_id']}"
    matches=[r for r in runs if r.get('event')=='workflow_dispatch' and r.get('display_title')==expected]
    if len(matches)!=1:
        return {**record,'status':'dispatch_unresolved' if not matches else 'ambiguous_run','completion_verified':False}
    run=matches[0];result={**record,'recovery_run_id':str(run['id']),'completion_verified':False}
    if run['status']!='completed':return {**result,'status':'running'}
    if run.get('conclusion')!='success':return {**result,'status':'recovery_failed'}
    if record.get('workflow')=='intelligence-shadow.yml':
        return {**result,'status':'collection_recovered','completion_verified':False}
    linked=[r for r in receipts if str(r.get('run_id'))==str(run['id']) and r.get('recovery_id')==record['recovery_id'] and str(r.get('failed_run_id'))==str(record['failed_run_id'])]
    if not linked:return {**result,'status':'receipt_missing'}
    receipt=max(linked,key=lambda r:r.get('observed_at',''))
    valid=bool(receipt.get('archive_revision')) and not receipt.get('pending') and not receipt.get('candidate_mismatches') and bool(receipt.get('verified'))
    return {**result,'status':'delivery_verified' if valid else 'delivery_pending','completion_verified':valid,'archive_revision':receipt.get('archive_revision'),'receipt_run_id':receipt.get('run_id'),'receipt_observed_at':receipt.get('observed_at'),'verified_slugs':receipt.get('verified',[])}

def plan_recovery(ledger,workflow,runs,now):
    # Never turn a normal workflow_dispatch into evidence of an earlier retry.
    if any(r['status']!='completed' for r in runs):return None
    terminal=sorted(runs,key=lambda r:r['created_at'],reverse=True)
    latest=terminal[0] if terminal else None
    if not latest or latest.get('conclusion') not in ('failure','timed_out'):return None
    stamp=datetime.fromisoformat((latest.get('updated_at') or latest['created_at']).replace('Z','+00:00'))
    if not timedelta(minutes=10)<=now-stamp<=timedelta(hours=24):return None
    failed=str(latest['id'])
    key=workflow+':'+failed
    if key in ledger['tasks']:return None
    ancestors=[r for r in ledger['tasks'].values() if str(r.get('recovery_run_id'))==failed]
    attempts=(ancestors[0].get('attempt',1)+1) if ancestors else 1
    if attempts>3:return None
    return key,{'workflow':workflow,'failed_run_id':failed,'recovery_id':'raven-'+failed+'-'+str(attempts),'attempt':attempts,'status':'dispatch_intent','requested_at':now.isoformat(),'completion_verified':False,'dispatch_accepted':None}
