"""GitHub runner entry point; ledger and receipts live on independent branches."""
import json,os,subprocess
from pathlib import Path
from datetime import datetime,timezone
from recovery_ledger import reconcile,plan_recovery,observe_failures
from health_report import health
from publication_receipt import load,content_digest
ROOT=Path(__file__).resolve().parent.parent
OPS=Path('/tmp/raven-operations')

def run(*args):return subprocess.check_output(args,text=True,cwd=ROOT).strip()
def api(path):return json.loads(run('gh','api','repos/'+os.environ['GITHUB_REPOSITORY']+'/'+path))
def persist(ledger):
    (OPS/'recovery-ledger.json').write_text(json.dumps(ledger,ensure_ascii=False,indent=2)+'\n')
    run('git','-C',str(OPS),'add','recovery-ledger.json')
    if (OPS/'health-report.json').exists():run('git','-C',str(OPS),'add','health-report.json','health')
    if subprocess.run(['git','-C',str(OPS),'diff','--cached','--quiet']).returncode:
        run('git','-C',str(OPS),'commit','-m','Persist recovery intent and outcome')
        run('git','-C',str(OPS),'push','origin','HEAD:refs/heads/intelligence-operations')

def main():
    run('git','fetch','origin','main','intelligence-data','intelligence-operations','intelligence-receipts')
    run('git','worktree','add','--detach',str(OPS),'origin/intelligence-operations')
    run('git','-C',str(OPS),'config','user.name','raven-operations-bot')
    run('git','-C',str(OPS),'config','user.email','raven-operations-bot@users.noreply.github.com')
    p=OPS/'recovery-ledger.json'
    ledger=json.loads(p.read_text()) if p.exists() else {'schemaVersion':1,'tasks':{}}
    receipts=[]
    files=run('git','ls-tree','-r','--name-only','origin/intelligence-receipts').splitlines()
    for file in files:
        if file.startswith('runs/') and file.endswith('.json'):
            receipts.append(json.loads(run('git','show','origin/intelligence-receipts:'+file)))
    workflows=['intelligence-shadow.yml','publish-intelligence.yml']
    runs={w:api('actions/workflows/'+w+'/runs?per_page=100')['workflow_runs'] for w in workflows}
    for key,record in list(ledger['tasks'].items()):
        if record.get('status')!='delivery_verified':
            historical=runs[record['workflow']][:]
            if record.get('recovery_run_id') and not any(str(r['id'])==record['recovery_run_id'] for r in historical):
                historical.append(api('actions/runs/'+record['recovery_run_id']))
            ledger['tasks'][key]=reconcile(record,historical,receipts)
    now=datetime.now(timezone.utc)
    archive_cache={}
    def same_content(before,after,slugs):
        try:
            for rev in (before,after):
                if not rev:return False
                if rev not in archive_cache:archive_cache[rev]={l:load(rev,l) for l in ('zh','en')}
            return all(all(s in archive_cache[r][l] for r in (before,after) for l in ('zh','en')) and content_digest(archive_cache[before],s)==content_digest(archive_cache[after],s) for s in slugs)
        except (ValueError,subprocess.CalledProcessError):return False
    for workflow in workflows:
        ledger['observations']=observe_failures(ledger.get('observations',{}),workflow,runs[workflow],receipts,now,same_content)
    def branch_records(branch,prefix):
        names=run('git','ls-tree','-r','--name-only',branch).splitlines()
        return [json.loads(run('git','show',branch+':'+p)) for p in names if p.startswith(prefix) and p.endswith('.json')]
    report=health(branch_records('origin/main','content/collector/editor-runs/'),receipts,branch_records('origin/intelligence-data','heartbeats/'),runs,now)
    report['watchdog_run_id']=os.environ.get('GITHUB_RUN_ID')
    (OPS/'health-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    (OPS/'health').mkdir(exist_ok=True)
    (OPS/'health'/(str(os.environ.get('GITHUB_RUN_ID','local'))+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    ledger['observed_at']=now.isoformat()
    ledger['watchdog_run_id']=os.environ.get('GITHUB_RUN_ID')
    persist(ledger)
    # A push is a diagnostic run. Recovery is executed on scheduled/manual runs.
    for workflow in workflows:
        if os.environ.get('GITHUB_EVENT_NAME')=='push':continue
        fresh=api('actions/workflows/'+workflow+'/runs?per_page=100')['workflow_runs']
        planned=plan_recovery(ledger,workflow,fresh,now)
        if not planned:continue
        key,record=planned;ledger['tasks'][key]=record
        persist(ledger)  # Crash after this point is an unresolved intent, never a blind retry.
        result=subprocess.run(['gh','workflow','run',workflow,'--ref','main','-f','recovery_id='+record['recovery_id'],'-f','failed_run_id='+record['failed_run_id']],capture_output=True,text=True,timeout=60)
        record['dispatch_accepted']=result.returncode==0
        record['status']='submitted' if result.returncode==0 else 'dispatch_failed_or_unknown'
        record['error']=result.stderr[:500] if result.returncode else None
        persist(ledger)
    Path('watchdog-status.json').write_text(json.dumps(ledger,indent=2))
    print(json.dumps({'tracked':len(ledger['tasks']),'statuses':{k:r['status'] for k,r in ledger['tasks'].items()}}))
if __name__=='__main__':main()
