import unittest
from preflight import archived_source
class PreflightTests(unittest.TestCase):
    def test_old_and_new_revision(self):
        u="https://example.org/story"
        index={"en":{"a":{"date":"2026-12-01","sourceUrls":[u]}}}
        record={"url":u,"reported_date":"2026-11-30"}
        self.assertEqual(archived_source(record,index),"a")
        self.assertIsNone(archived_source(dict(record,updated_date="2026-12-02"),index))
        self.assertIsNone(archived_source(dict(record,url=u+"2"),index))
