"""Cross-cycle recovery ledger. Dispatch intent is persisted before API mutation."""
from datetime import datetime,timezone,timedelta

def observe_failures(previous,workflow,runs,receipts,now,same_content):
    """Track failures even when a later scheduled run has already succeeded."""
    observations=dict(previous)
    for run in runs:
        if run.get('conclusion') not in ('failure','timed_out'):continue
        stamp=datetime.fromisoformat(run['created_at'].replace('Z','+00:00'))
        if now-stamp>timedelta(hours=24):continue
        ident=str(run['id']);key=workflow+':'+ident
        old=observations.get(key,{})
        record={**old,'workflow':workflow,'failed_run_id':ident,'recovery_id':old.get('recovery_id','observed-'+ident),'failed_at':run['created_at'],'status':'failure_observed','completion_verified':False}
        failed=[r for r in receipts if str(r.get('run_id'))==ident and (r.get('pending') or r.get('candidate_mismatches'))]
        if failed:
            original=max(failed,key=lambda r:r.get('observed_at',''))
            pending=set(original.get('pending',[]))|set(original.get('candidate_mismatches',[]))
            record.update({'failed_archive_revision':original.get('archive_revision'),'pending_slugs':sorted(pending)})
            later=sorted((r for r in receipts if r.get('observed_at','')>original.get('observed_at','')),key=lambda r:r['observed_at'])
            for receipt in later:
                if pending<=set(receipt.get('verified',[])) and not pending&(set(receipt.get('pending',[]))|set(receipt.get('candidate_mismatches',[]))) and same_content(original.get('archive_revision'),receipt.get('archive_revision'),pending):
                    record.update({'status':'delivery_verified','completion_verified':True,'recovery_method':'later-publication-run','recovery_run_id':str(receipt['run_id']),'archive_revision':receipt['archive_revision'],'receipt_observed_at':receipt['observed_at'],'verified_slugs':sorted(pending)})
                    break
        observations[key]=record
    return observations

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
