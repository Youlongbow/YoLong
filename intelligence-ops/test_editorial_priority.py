import unittest
from editorial_priority import classify
from fact_lock import build
class EditorialTests(unittest.TestCase):
    def test_priority(self):
        self.assertEqual(classify("Chinese workers kidnapped near Simandou")["priority"],"P0")
        self.assertEqual(classify("Local football results")["score"],0)
        self.assertGreater(classify("西芒杜矿业项目遭袭击")["score"],classify("Copper market outlook")["score"])
    def test_anchors(self):
        r={"url":"https://example.org/news","publisher":"Example","title":"Mine reports 25 workers","reported_date":"2026-11-30","retrieved_at":"2026-12-01T00:00:00Z","excerpt":"The company reported 25 workers affected by a closure. "+"The source describes operational disruption. "*4}
        a=build([r])[0]
        self.assertEqual(a["reported_date"],r["reported_date"])
        self.assertTrue(any(x["literal"]=="25 workers" for x in a["numeric_mentions"]))
        self.assertEqual(a,build([r])[0])
