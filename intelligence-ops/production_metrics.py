"""Business metrics derived from individual evidence records; unknown stays null."""
from datetime import datetime,timedelta

def measured(editor_runs,receipts,collection_ids=None):
    checked=set();submitted={};published=set();urgent=set();handled=set();fact_ok=0;source_ok=0;qualified=0
    for run in editor_runs:
        urgent.update(run.get('urgentCandidateIds',[]))
        for verification in run.get('verifications',[]):
            ids=verification.get('candidateIds',[])
            if ids and verification.get('sources') and verification.get('checkedAt') and verification.get('outcome') in ('qualified','duplicate','excluded'):
                checked.add(ids[0]);handled.update(ids)
        for event in run.get('submissions',[]):
            if event.get('commit') and event.get('slug'):submitted[event['slug']]=event
    for receipt in receipts:
        for event in receipt.get('accepted_records',[]):
            slug=event.get('slug')
            if slug not in submitted:continue
            e=event.get('editorial') or {}
            if not e.get('sources') or not e.get('checks'):continue
            if slug in receipt.get('verified',[]) and slug not in receipt.get('pending',[]) and slug not in receipt.get('candidate_mismatches',[]):published.add(slug)
    for slug in published:
        # The receipt carries the editor's evidence; counts are editorial attestations,
        # with independent archive/source audit required for final acceptance.
        rows=[x for r in receipts for x in r.get('accepted_records',[]) if x.get('slug')==slug]
        e=rows[-1].get('editorial',{})
        qualified+=1;fact_ok+=int(e.get('checks',{}).get('factsAligned') is True);source_ok+=int(bool(e.get('sources')))
    return {'new_candidate_count':len(set(collection_ids)) if collection_ids is not None else None,'deeply_checked':len(checked),'submitted':len(submitted),'published':len(published),'urgent_total':len(urgent),'urgent_handled':len(urgent&handled),'urgent_rate':len(urgent&handled)/len(urgent) if urgent else None,'bilingual_editor_attestation_rate':fact_ok/qualified if qualified else None,'source_record_rate':source_ok/qualified if qualified else None,'publication_success_rate':len(published)/len(submitted) if submitted else None,'duplicate_publication_rate':None}

def evaluate_targets(metrics,independent_audit):
    return {
        'candidate_throughput':metrics.get('effective_candidate_count') is not None and metrics['effective_candidate_count']>=150,
        'deep_checks':metrics.get('deeply_checked',0)>=30,
        'bilingual_output':10<=metrics.get('published',0)<=20,
        'urgent_priority':independent_audit.get('urgent_priority_rate')==1,
        'bilingual_facts':independent_audit.get('bilingual_fact_rate')==1,
        'original_sources':independent_audit.get('original_source_rate')==1,
        'duplicate_rate':independent_audit.get('duplicate_publication_rate') is not None and independent_audit['duplicate_publication_rate']<=.01,
        'publication_rate':metrics.get('publication_success_rate') is not None and metrics['publication_success_rate']>=.99,
        'zero_cost':independent_audit.get('incremental_service_cost')==0,
        'unattended':independent_audit.get('manual_interventions')==0,
    }
