import argparse,json,time,hashlib
from pathlib import Path
import requests
p=argparse.ArgumentParser();p.add_argument('--wait',type=int,default=0);a=p.parse_args()
root=Path(__file__).resolve().parents[1]
local=json.loads((root/'dist/content/uas-release.json').read_text())
until=time.monotonic()+a.wait
while True:
    try:
        base='https://www.ravenlong.com'
        remote=requests.get(base+'/content/uas-release.json',params={'check':time.time()},timeout=30);remote.raise_for_status();remote=remote.json()
        assert remote['revision']==local['revision'],f"Deployment pending: {remote.get('revision')} != {local['revision']}"
        r=requests.get(base+remote['index'],timeout=60);r.raise_for_status();records=r.json();assert len(records)==local['total']
        # Verify every immutable shard byte-for-byte, including the original links.
        import concurrent.futures
        def check(n):
            path=remote['base']+str(n)+'.json';res=requests.get(base+path,timeout=60);res.raise_for_status()
            assert res.content==(root/'dist'/path.lstrip('/')).read_bytes(),path
            return len(res.json())
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:assert sum(ex.map(check,range(remote['shards'])))==local['total']
        for lang in ('zh','en'):
            page=requests.get(base+f'/uas/{lang}/',timeout=30);page.raise_for_status();assert local['revision'] in page.text
            detail=requests.get(base+f'/uas/{lang}/record/?id='+records[0]['id'],timeout=30);detail.raise_for_status();assert 'id="detail"' in detail.text
        print(json.dumps({'status':'verified','revision':remote['revision'],'records':len(records),'shards':remote['shards'],'languages':['zh','en']}));break
    except Exception as e:
        print(str(e),flush=True)
        if time.monotonic()>=until:raise
        time.sleep(20)
