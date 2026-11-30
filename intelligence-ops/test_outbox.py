import tempfile
import unittest
from outbox import prepare
class OutboxTest(unittest.TestCase):
    def test_reject_unreviewed(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError): prepare({}, {}, [], d)
    def test_idempotent(self):
        url="https://example.org/report"
        p=dict(title="Synthetic test title",summary="Test",region="Test",body="Synthetic fixture "*10,eventDate="2026-11-30",sourceUrls=[url])
        zh={**p,"title":"测试事件中文标题用于检查"}
        e=dict(slug="test-fixture",date="2026-11-30",category="security",zh=zh,en=p)
        a=dict(factual_pass=True,duplicate_pass=True,scores=dict(facts=25,strategy=25,judgment=20,business=20,expression=10))
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(prepare(e,a,[url],d),prepare(e,a,[url],d))
            with self.assertRaises(ValueError): prepare(e,a,[],d)
if __name__=="__main__": unittest.main()
