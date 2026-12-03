"""Validate original-source review and the lease at the actual inbox commit.

Current lease expiry is irrelevant to already committed drafts. Git history is
used to reject an editor that submitted after expiry or after losing ownership.
"""
import json,re,subprocess
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent.parent

def dt(value):
    t=datetime.fromisoformat(value.replace('Z','+00:00'))
    if t.tzinfo is None: raise ValueError('Timezone required')
    return t

def validate(draft,lease,committed_at,batch):
    e=draft.get('editorial',{})
    if e.get('schemaVersion')!=2: raise ValueError('Editorial evidence schema v2 required')
    if not e.get('owner') or e['owner']!=lease.get('owner'): raise ValueError('Lease owner mismatch')
    if not e.get('token') or e['token']!=lease.get('token'): raise ValueError('Lease token mismatch')
    stamp=dt(committed_at)
    if not dt(lease['acquiredAt'])<=stamp<dt(lease['expiresAt']): raise ValueError('Submission outside lease')
    ids=draft.get('candidateIds',[])
    known={i for row in batch['queue'] for i in [row['id'],*row.get('aliasIds',[])]}
    if not ids or not set(ids)<=known: raise ValueError('Candidates absent from pinned batch')
    if str(e.get('collectionRunId'))!=str(batch.get('collectionRunId')): raise ValueError('Editorial collection mismatch')
    if e.get('batchGenerated')!=batch.get('generated'): raise ValueError('Editorial batch mismatch')
    urls=set(draft['zh'].get('sourceUrls',[]))
    if not urls or urls!=set(draft['en'].get('sourceUrls',[])): raise ValueError('Bilingual source mismatch')
    reviewed=e.get('sources',[])
    # Review metadata may cover a subset of cited sources; historical links need not be reviewed again.
    for url in urls:
        u=urlsplit(url)
        if u.scheme!='https' or not u.hostname or u.hostname=='news.google.com' or u.username or u.password or u.path in ('','/'):
            raise ValueError('Original article URL required')
    if not {x.get('url') for x in reviewed}<=urls: raise ValueError('Reviewed source absent from citations')
    for source in reviewed:
        u=urlsplit(source['url'])
        if u.scheme!='https' or not u.hostname or u.hostname=='news.google.com' or u.username or u.password or u.path in ('','/'):
            raise ValueError('Original article URL required')
        if not all(source.get(k) for k in ('publisher','title','reportedDate','checkedAt','finding')): raise ValueError('Incomplete source review')
        if dt(source['checkedAt'])>stamp: raise ValueError('Source review after submission')
        datetime.strptime(source['reportedDate'],'%Y-%m-%d')
    checks=e.get('checks',{})
    for key in ('factsAligned','datesChecked','originalSourcesOpened','duplicateChecked','operationalAnalysis'):
        if checks.get(key) is not True: raise ValueError('Editorial check missing: '+key)
    return True

def git(*args): return subprocess.check_output(['git',*args],cwd=ROOT,text=True).strip()
def main():
    result={}
    for p in sorted((ROOT/'content/inbox').glob('*.json')):
        path=str(p.relative_to(ROOT))
        try:
            draft=json.loads(p.read_text())
            # Existing manual publication remains supported; candidate-linked
            # automated output always requires the verified editorial contract.
            if not draft.get('candidateIds'):
                if draft.get('editorial'): raise ValueError('Editorial candidateIds required')
                result[p.name]={'allowed':True,'mode':'legacy-manual'};continue
            sha=git('log','-1','--format=%H','--',path)
            stamp=git('show','-s','--format=%cI',sha)
            lease=json.loads(git('show',sha+'^:content/collector/editor-lease.json'))
            ref=draft.get('editorial',{}).get('batchRevision','')
            if not re.fullmatch(r'[a-f0-9]{40}',ref): raise ValueError('Pinned batch revision required')
            subprocess.run(['git','merge-base','--is-ancestor',ref,sha],cwd=ROOT,check=True,capture_output=True)
            batch=json.loads(git('show',ref+':content/collector/editor-batch.json'))
            validate(draft,lease,stamp,batch)
            result[p.name]={'allowed':True,'submission_commit':sha,'committed_at':stamp,'owner':lease['owner'],'collection_run_id':batch.get('collectionRunId')}
        except Exception as exc:
            result[p.name]={'allowed':False,'reason':str(exc)[:500]}
    Path('/tmp/raven-editor-gate.json').write_text(json.dumps(result))
    print(json.dumps(result))
if __name__=='__main__':main()
