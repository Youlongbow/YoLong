"""Regression checks for event identity, date semantics and public schema."""
import importlib.util,json,sys,copy
from pathlib import Path
sys.argv=[__file__]
spec=importlib.util.spec_from_file_location('uas_import',Path(__file__).with_name('uas-import.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def sample(id,source='FAA',title='Sightings in one city',body='One distinct report'):
    return m.record(id,'2026-01-01','US','Miami',m.pair(title,'标题'),m.pair(body,'事件事实'),source,['https://example.org/quarter.xlsx'],method='sighting')
a,b=sample('a'),sample('b',body='Another distinct report')
assert len(m.deduplicate([copy.deepcopy(a),copy.deepcopy(b)]))==2,'Distinct same-day sightings lost'
assert len(m.deduplicate([copy.deepcopy(a),copy.deepcopy(a)]))==1,'Exact duplicate retained'
a=sample('ship-a','DroneLedger','Ship A attacked','Ship A event')
b=sample('ship-b','DroneLedger','Ship B attacked','Ship B event')
assert len(m.deduplicate([a,b]))==2,'Shared source article collapsed different ships'
assert m.date_value('2026-03')=='2026-03','Month precision invented day'
assert m.classify('Possible drone sighting at airport')=='sighting'
assert m.classify('Unauthorized flight in restricted airspace')=='intrusion'
m.restore_faa_snapshot()
assert len(m.new)==13118,'FAA historical snapshot incomplete'
m.restore_faa_snapshot()
assert len(m.new)==13118,'Snapshot recovery is not idempotent'
p=m.ROOT/'content/uas-historical.json';d=json.loads(p.read_text())
if d.get('schemaVersion')==2:
    r=d['records'];assert len({x['id'] for x in r})==len(r)
    for x in r:
        assert x['method'] in m.METHODS,x['id']
        assert x['actor'] in {'state','armed','terrorist','criminal','protesters','individual','unknown'},x['id']
        assert x['sourceUrls'] and all(u.startswith(('https://','http://')) for u in x['sourceUrls']),x['id']
        for k in ('title','report','location','country','scenario','threatMethodology'):
            assert all(x[k].get(l) for l in ('zh','en')),(x['id'],k)
        assert not any(k in x for k in ('riskScore','credibilityRating','recommendations','analysis')),x['id']
        if x['recordKind']=='aggregate':assert x.get('reportingWindow'),x['id']
        if x['source']=='NASA ASRS':assert '航空母舰' not in x['report']['zh'],x['id']
    print('UAS schema validated:',len(r))
print('UAS identity and date regression tests passed')
