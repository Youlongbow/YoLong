import copy,hashlib,json,unittest
from handoff_contract import validate as handoff
from editor_gate import validate as editorial
from verify_live import check

class DeliveryContracts(unittest.TestCase):
 def test_immutable_collection_identity(self):
  raw=b'[]';h={'run_id':'42','collection_complete':True};m={'run_id':'42','count':0,'sha256':hashlib.sha256(raw).hexdigest()}
  self.assertEqual(handoff(h,m,raw,'42'),[])
  for bad_h,bad_m,bad_raw,run in [(h,m,raw,'43'),({**h,'collection_complete':False},m,raw,'42'),(h,m,b'[{}]','42'),(h,{**m,'run_id':'41'},raw,'42')]:
   with self.assertRaises(ValueError):handoff(bad_h,bad_m,bad_raw,run)
 def fixture(self):
  url='https://example.org/article'
  lease={'owner':'editor-1','token':'token-1','acquiredAt':'2026-01-01T00:00:00Z','expiresAt':'2026-01-01T00:45:00Z'}
  batch={'queue':[{'id':'c1','aliasIds':['c2']}],'collectionRunId':'42','generated':'snapshot'}
  draft={'candidateIds':['c1','c2'],'zh':{'sourceUrls':[url]},'en':{'sourceUrls':[url]},'editorial':{'schemaVersion':2,'owner':'editor-1','token':'token-1','collectionRunId':'42','batchGenerated':'snapshot','sources':[{'url':url,'publisher':'Publisher','title':'Headline','reportedDate':'2026-01-01','checkedAt':'2026-01-01T00:05:00Z','finding':'Reviewed article facts'}],'checks':dict.fromkeys(['factsAligned','datesChecked','originalSourcesOpened','duplicateChecked','operationalAnalysis'],True)}}
  return draft,lease,batch
 def test_lease_expiry_and_takeover(self):
  d,l,b=self.fixture();self.assertTrue(editorial(d,l,'2026-01-01T00:10:00Z',b))
  for lease,stamp in [({**l,'owner':'editor-2'},'2026-01-01T00:10:00Z'),(l,l['expiresAt']),({**l,'token':'new-token'},'2026-01-01T00:10:00Z')]:
   with self.assertRaises(ValueError):editorial(d,lease,stamp,b)
 def test_source_fact_gate(self):
  for mutation in ['source','candidate','check','batch']:
   d,l,b=self.fixture()
   if mutation=='source':d['en']['sourceUrls']=[]
   if mutation=='candidate':d['candidateIds']=['unknown']
   if mutation=='check':d['editorial']['checks']['factsAligned']=False
   if mutation=='batch':d['editorial']['batchGenerated']='stale'
   with self.assertRaises(ValueError):editorial(d,l,'2026-01-01T00:10:00Z',b)
 def test_live_requires_full_body_not_only_title(self):
  record={'slug':'s','date':'2026-01-01','title':'Title','body':'new body','summary':'summary','sourceUrls':['https://example.org/a']}
  event={'slug':'s','date':record['date'],'zh':record}
  cache={'https://example.org/content/security-zh.json':{'events':[{**record,'body':'old body'}]}}
  self.assertFalse(check('https://example.org',event,'zh',cache)['visible'])
  cache['https://example.org/content/security-zh.json']['events']=[record]
  self.assertTrue(check('https://example.org',event,'zh',cache)['visible'])
