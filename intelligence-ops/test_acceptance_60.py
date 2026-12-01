import unittest
from datetime import datetime,timezone
from acceptance_60 import evaluate
class AcceptanceTest(unittest.TestCase):
 def test_trial(self):
  plan={"trial_id":"fixture","start":"2026-01-01T00:00:00Z"}
  c={"observed_at":"2026-01-01T00:10:00Z","collection_complete":True,"planned":127,"successful":127}
  e={"trial_id":"fixture","started_at":"2026-01-01T00:15:00Z","completed_at":"2026-01-01T00:40:00Z","lease_confirmed":True,"submitted_slugs":["fixture"],"manual_interventions":0,"incremental_service_cost":0}
  r={"observed_at":"2026-01-01T00:55:00Z","verified":["fixture"],"pending":[]}
  now=datetime(2026,1,1,1,tzinfo=timezone.utc)
  self.assertEqual(evaluate(plan,c,e,r,now)["status"],"PASS")
  for bad in ({**r,"observed_at":"2026-01-01T01:01:00Z"},{**r,"verified":[]},{**r,"pending":["fixture"]}):
   self.assertEqual(evaluate(plan,c,e,bad,now)["status"],"FAIL")
  self.assertEqual(evaluate(plan,c,{**e,"trial_id":"old"},r,now)["status"],"FAIL")
  self.assertEqual(evaluate(plan,c,{**e,"submitted_slugs":[]},r,now)["status"],"FAIL")
if __name__=="__main__":unittest.main()
