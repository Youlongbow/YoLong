import unittest
from operations_score import score,from_heartbeat,WEIGHTS
class OperationsScoreTests(unittest.TestCase):
    def test_partial(self):
        r=from_heartbeat({"planned":127,"successful":127})
        self.assertEqual(r["earned_points"],15)
        self.assertEqual(r["unknown_weight"],85)
        self.assertIsNone(r["score"])
    def test_complete(self):
        self.assertEqual(score(dict.fromkeys(WEIGHTS,1))["score"],100)
    def test_invalid(self):
        with self.assertRaises(ValueError): score({"execution":1.1})
