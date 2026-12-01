import unittest
from update_guard import merge_sources
class MergeTests(unittest.TestCase):
    def test_history(self):
        old={"date":"2026-11-20","eventDate":"2026-11-19","sourceUrls":["https://example.org/old"]}
        index={l:{"event":old} for l in ("zh","en")}
        new="https://example.org/new"
        event={"slug":"event","date":"2026-11-21",**{l:dict(old,sourceUrls=[new]) for l in ("zh","en")}}
        merged,allowed=merge_sources(event,index,[new])
        self.assertEqual(set(allowed),{new,"https://example.org/old"})
        self.assertEqual(merged["zh"]["sourceUrls"],merged["en"]["sourceUrls"])
        event["en"]["sourceUrls"]=[new,"https://example.org/invented"]
        with self.assertRaises(ValueError): merge_sources(event,index,[new])
