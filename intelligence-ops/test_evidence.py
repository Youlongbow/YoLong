import unittest
import evidence
import archive_index
class EvidenceTest(unittest.TestCase):
    def test_discovery_rejected(self):
        r=dict(url="https://news.google.com/rss/articles/abc",publisher="Test",title="Test",reported_date="2026-11-30",excerpt="x"*120,retrieved_at="2026-11-30T00:00:00Z")
        with self.assertRaises(ValueError): evidence.validate(r)
        r["url"]="https://example.org/news"
        self.assertEqual(len(evidence.validate(r)),64)
    def test_source_match(self):
        idx={"en":{"old":{"title":"Other","date":"2026-11-29","sourceUrls":["https://example.org/a"]}}}
        self.assertEqual(archive_index.suggest("New title",["https://example.org/a"],idx)[0]["slug"],"old")
if __name__=="__main__": unittest.main()
