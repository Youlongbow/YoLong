import unittest
from datetime import datetime,timezone
from health_report import health
class HealthTests(unittest.TestCase):
    def test_raw_volume_does_not_pass_effective_candidate_target(self):
        now=datetime(2026,1,1,1,tzinfo=timezone.utc)
        h=health([],[],[{'observed_at':now.isoformat(),'collection_complete':True,'new_candidate_ids':[str(i) for i in range(200)]}],{},now)
        self.assertEqual(h['metrics']['new_candidate_count'],200)
        self.assertIsNone(h['metrics']['effective_candidate_count'])
        self.assertFalse(h['targets']['candidate_throughput'])
        self.assertIn('no_persisted_editor_verification_in_last_hour',h['issues'])
    def test_old_work_and_duplicate_receipts_do_not_inflate_current_hour(self):
        now=datetime(2026,1,1,2,tzinfo=timezone.utc)
        runs=[{'owner':'stalled','startedAt':'2026-01-01T00:00:00Z','verifications':[{'checkedAt':'2026-01-01T00:10:00Z','candidateIds':['a'],'sources':[{}],'outcome':'qualified'}]}]
        h=health(runs,[{'observed_at':'2026-01-01T00:10:00Z','verified':['s']},{'observed_at':'2026-01-01T01:30:00Z','verified':['s']}],[],{},now)
        self.assertEqual(h['metrics']['deeply_checked'],0)
        self.assertEqual(h['metrics']['first_verified_in_window'],0)
        self.assertEqual(h['unfinished_editor_runs'],['stalled'])
