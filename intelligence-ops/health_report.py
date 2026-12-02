"""Observed one-hour cohort metrics. Missing evidence remains unknown."""
from datetime import datetime,timedelta
from production_metrics import measured,evaluate_targets

def health(editor_runs,receipts,heartbeats,workflow_runs,now):
    start=now-timedelta(hours=1)
    def within(value):
        try:return start<=datetime.fromisoformat(value.replace('Z','+00:00'))<=now
        except (ValueError,TypeError,AttributeError):return False
    scoped=[]
    for r in editor_runs:
        scoped.append({**r,'verifications':[v for v in r.get('verifications',[]) if within(v.get('checkedAt'))],
                       'submissions':[s for s in r.get('submissions',[]) if within(s.get('submittedAt'))],
                       'urgentCandidateIds':r.get('urgentCandidateIds',[]) if within(r.get('startedAt')) else []})
    batches=[h for h in heartbeats if within(h.get('observed_at')) and h.get('collection_complete') is True]
    new_ids=set(i for h in batches for i in h.get('new_candidate_ids',[]))
    metrics=measured(scoped,receipts,sorted(new_ids) if batches else None)
    relevant=set(i for r in scoped for v in r['verifications'] if v.get('outcome')=='qualified' and v.get('sources') for i in v.get('candidateIds',[]))
    reviewed=set(i for r in scoped for v in r['verifications'] if v.get('outcome') in ('qualified','duplicate','excluded') and v.get('sources') for i in v.get('candidateIds',[]))
    metrics['effective_candidate_count']=len(new_ids&relevant) if batches and new_ids<=reviewed else None
    metrics['effective_candidates_confirmed_lower_bound']=len(new_ids&relevant)
    metrics['candidate_relevance_unreviewed']=len(new_ids-reviewed) if batches else None
    first_published={}
    for receipt in sorted(receipts,key=lambda r:r.get('observed_at','')):
        for slug in receipt.get('verified',[]):
            if slug not in receipt.get('pending',[]) and slug not in receipt.get('candidate_mismatches',[]):
                first_published.setdefault(slug,receipt.get('observed_at'))
    metrics['first_verified_in_window']=sum(within(stamp) for stamp in first_published.values())
    issues=[]
    if not batches:issues.append('no_completed_collection_in_last_hour')
    if not metrics['deeply_checked']:issues.append('no_persisted_editor_verification_in_last_hour')
    if not metrics['published']:issues.append('no_verified_publication_from_hourly_submission_cohort')
    interrupted=[r['owner'] for r in editor_runs if r.get('startedAt') and not r.get('completedAt') and not within(r['startedAt'])]
    if interrupted:issues.append('unfinished_editor_runs')
    workflows={}
    for name,runs in workflow_runs.items():
        latest=max(runs,key=lambda r:r.get('created_at',''),default={})
        workflows[name]={k:latest.get(k) for k in ('id','status','conclusion','created_at','html_url')}
        if latest.get('conclusion') in ('failure','timed_out'):issues.append('workflow_failed:'+name)
    return {'schemaVersion':2,'observed_at':now.isoformat(),'window_start':start.isoformat(),'window_end':now.isoformat(),
            'mode':'rolling-observation-not-formal-trial','metric_scope':'Submissions and reviews timestamped within the last hour; separate first-live verification count.',
            'metrics':metrics,'independentAudit':{},'targets':evaluate_targets(metrics,{}),
            'status':'DEGRADED' if issues else 'OBSERVING','issues':issues,'unfinished_editor_runs':interrupted,'workflows':workflows,
            'remediation':{'editor_stall':'Inspect the sole ChatGPT editor task and durable checkpoints; GitHub must not fabricate editorial output.',
                           'publication_failure':'Reconcile per-run receipts and dispatch a bounded correlated retry.',
                           'unknown_quality':'Require source and bilingual semantic audit before formal acceptance.'}}
