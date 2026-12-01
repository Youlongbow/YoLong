import unittest
from datetime import datetime,timezone
from watchdog import inspect, inspect_publisher, assess_recovery
class WatchdogTests(unittest.TestCase):
    def test_missing_active_success(self):
        now=datetime(2026,12,1,13,40,tzinfo=timezone.utc)
        self.assertTrue(inspect([],now)["recovery_needed"])
        row={"event":"schedule","created_at":"2026-12-01T12:01:00Z","status":"in_progress"}
        self.assertFalse(inspect([row],now)["recovery_needed"])
        row.update(status="completed",conclusion="success")
        result=inspect([row],now)
        self.assertFalse(result["recovery_needed"])
        self.assertFalse(result["delivery_verified"])
        row["conclusion"]="failure"
        self.assertTrue(inspect([row],now)["recovery_needed"])

    def test_overdue_active(self):
        now=datetime(2026,12,1,13,40,tzinfo=timezone.utc)
        row={"id":123,"event":"schedule","created_at":"2026-12-01T12:00:00Z","status":"in_progress"}
        result=inspect([row],now)
        self.assertTrue(result["timeout_detected"])
        self.assertEqual(result["overdue_run_ids"],[123])
        self.assertFalse(result["recovery_needed"])

    def test_fault_classification_and_retry_limit(self):
        now=datetime(2026,12,1,13,40,tzinfo=timezone.utc)
        self.assertEqual(inspect([],now)["diagnosis"],"schedule_missing")
        row={"id":101,"event":"schedule","created_at":"2026-12-01T12:01:00Z","status":"completed","conclusion":"failure"}
        result=inspect([row],now)
        self.assertEqual(result["diagnosis"],"collection_failed")
        self.assertEqual(result["failed_runs"],[{"run_id":101,"conclusion":"failure"}])
        retry={**row,"id":102,"event":"workflow_dispatch","created_at":"2026-12-01T13:10:00Z"}
        result=inspect([row,retry],now)
        self.assertEqual(result["diagnosis"],"recovery_exhausted")
        self.assertEqual(result["recovery_attempt_count"],1)
        self.assertFalse(result["recovery_needed"])
        retry["conclusion"]="success"
        result=inspect([row,retry],now)
        self.assertEqual(result["diagnosis"],"workflow_success")
        self.assertFalse(result["delivery_verified"])

    def test_publisher_recovery_guards(self):
        now=datetime(2026,12,1,13,40,tzinfo=timezone.utc)
        row={"id":201,"event":"schedule","created_at":"2026-12-01T13:00:00Z","updated_at":"2026-12-01T13:10:00Z","status":"completed","conclusion":"failure"}
        self.assertTrue(inspect_publisher([row],now)["recovery_needed"])
        self.assertFalse(inspect_publisher([{**row,"updated_at":"2026-12-01T13:35:00Z"}],now)["recovery_needed"])
        self.assertFalse(inspect_publisher([{**row,"event":"workflow_dispatch"}],now)["recovery_needed"])
        self.assertFalse(inspect_publisher([row,{**row,"id":202,"status":"in_progress"}],now)["recovery_needed"])
        self.assertFalse(inspect_publisher([{**row,"conclusion":"success"}],now)["recovery_needed"])

    def test_exact_recovery_correlation(self):
        original={"id":201,"created_at":"2026-12-01T13:00:00Z","event":"schedule","status":"completed","conclusion":"failure"}
        unrelated={"id":202,"created_at":"2026-12-01T13:20:00Z","event":"workflow_dispatch","status":"completed","conclusion":"success","display_title":"Publish bilingual RAVEN intelligence"}
        record={"dispatch_accepted":True,"failed_run_id":201,"recovery_id":"watchdog-42-1"}
        self.assertEqual(assess_recovery(record,[original,unrelated])["status"],"recovery_run_unresolved")
        actual={**unrelated,"id":203,"display_title":"RAVEN recovery watchdog-42-1 failed 201"}
        result=assess_recovery(record,[original,unrelated,actual])
        self.assertEqual(result["recovery_run_id"],203)
        self.assertFalse(result["completion_verified"])
        self.assertEqual(result["status"],"workflow_success_delivery_unverified")
        self.assertEqual(assess_recovery(record,[original,actual,{**actual,"id":204}])["status"],"recovery_run_unresolved")
