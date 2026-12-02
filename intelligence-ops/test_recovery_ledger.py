import unittest
from datetime import datetime,timezone
from recovery_ledger import plan_recovery,reconcile,observe_failures
class RecoveryLedgerTests(unittest.TestCase):
 def setUp(self):
  self.now=datetime(2026,1,1,1,tzinfo=timezone.utc)
  self.failed={'id':100,'created_at':'2026-01-01T00:00:00Z','updated_at':'2026-01-01T00:10:00Z','status':'completed','conclusion':'failure','event':'workflow_dispatch'}
  self.ledger={'tasks':{}}
 def test_dispatch_failure_is_eligible_and_persisted_intent_prevents_duplicate(self):
  key,r=plan_recovery(self.ledger,'publish-intelligence.yml',[self.failed],self.now)
  self.ledger['tasks'][key]=r
  self.assertIsNone(plan_recovery(self.ledger,'publish-intelligence.yml',[self.failed],self.now))
 def test_delayed_scheduled_publication_requires_matching_content(self):
  receipts=[{'run_id':'100','observed_at':'2026-01-01T00:10:00Z','archive_revision':'a','pending':['s']},
            {'run_id':'101','observed_at':'2026-01-01T00:20:00Z','archive_revision':'b','verified':['s'],'pending':[]}]
  result=observe_failures({},'publish-intelligence.yml',[self.failed],receipts,self.now,lambda a,b,s:True)
  record=result['publish-intelligence.yml:100']
  self.assertEqual(record['recovery_run_id'],'101');self.assertTrue(record['completion_verified'])
  self.assertEqual(record['failed_archive_revision'],'a')
  wrong=observe_failures({},'publish-intelligence.yml',[self.failed],receipts,self.now,lambda a,b,s:False)
  self.assertFalse(wrong['publish-intelligence.yml:100']['completion_verified'])
  self.assertIsNone(plan_recovery({'tasks':{}},'publish-intelligence.yml',[{**self.failed,'status':'queued'}],self.now))
 def test_cross_cycle_receipt_correlation(self):
  key,r=plan_recovery(self.ledger,'publish-intelligence.yml',[self.failed],self.now)
  run={**self.failed,'id':101,'conclusion':'success','display_title':f"RAVEN recovery {r['recovery_id']} failed 100"}
  self.assertEqual(reconcile(r,[run],[])['status'],'receipt_missing')
  receipt={'run_id':'101','recovery_id':r['recovery_id'],'failed_run_id':'100','archive_revision':'abc','verified':['s'],'pending':[]}
  self.assertTrue(reconcile(r,[run],[receipt])['completion_verified'])
  for invalid in [{**receipt,'run_id':'102'},{**receipt,'pending':['s']},{**receipt,'candidate_mismatches':['s']}]:
   self.assertFalse(reconcile(r,[run],[invalid])['completion_verified'])
  self.assertFalse(reconcile(r,[run,{**run,'id':102}],[receipt])['completion_verified'])
 def test_retry_bound(self):
  self.ledger['tasks']['old']={'recovery_run_id':'100','attempt':3}
  self.assertIsNone(plan_recovery(self.ledger,'publish-intelligence.yml',[self.failed],self.now))
