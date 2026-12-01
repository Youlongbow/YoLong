import unittest
from production_metrics import measured,evaluate_targets
class MetricsTests(unittest.TestCase):
 def test_unknown_never_passes(self):
  m=measured([],[])
  self.assertIsNone(m['publication_success_rate'])
  self.assertIsNone(m['new_candidate_count'])
  self.assertFalse(any(evaluate_targets(m,{}).values()))
 def test_submission_and_attestation_are_not_publication_or_audit(self):
  runs=[{'submissions':[{'slug':'s','commit':'sha'}],'verifications':[{'candidateIds':['a','alias'],'sources':[{'url':'url'}],'checkedAt':'time','outcome':'qualified'}]}]
  m=measured(runs,[])
  self.assertEqual(m['deeply_checked'],1);self.assertEqual(m['published'],0)
  receipts=[{'verified':['s'],'accepted_records':[{'slug':'s','editorial':{'sources':[{}],'checks':{'factsAligned':True}}}]}]
  m=measured(runs,receipts);self.assertEqual(m['published'],1)
  self.assertFalse(evaluate_targets(m,{})['bilingual_facts'])
