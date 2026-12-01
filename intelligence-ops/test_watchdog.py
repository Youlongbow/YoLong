import unittest
from datetime import datetime,timezone
from watchdog import inspect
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
