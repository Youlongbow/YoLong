import unittest
from datetime import datetime,timezone
from autonomy_acceptance import evaluate
class AcceptanceTests(unittest.TestCase):
    def test_exact_window(self):
        now=datetime(2026,12,1,0,30,tzinfo=timezone.utc)
        r=evaluate([],now)
        self.assertEqual(r["expected_slots"],60)
        self.assertEqual(r["missing_or_failed"][-1],"2026-11-30T12:00:00+00:00")
        receipts=[dict(slot=s,mode="production",trigger="schedule",collection_complete=True,editorial_complete=True,publication_verified=True,zero_incremental_cost_verified=True) for s in r["missing_or_failed"]]
        self.assertTrue(evaluate(receipts,now)["accepted"])
        receipts[0]["mode"]="shadow"
        self.assertEqual(evaluate(receipts+receipts[1:],now)["passed_slots"],59)
