import unittest
from update_guard import validate
class UpdateTests(unittest.TestCase):
    def test_update(self):
        old={"date":"2026-11-20","eventDate":"2026-11-19","sourceUrls":["https://example.org/a"]}
        index={l:{"old":old} for l in ("zh","en")}
        event={"slug":"old","date":"2026-11-21","zh":dict(old),"en":dict(old)}
        self.assertTrue(validate(event,index))
        event["date"]="2026-11-20"
        with self.assertRaises(ValueError): validate(event,index)
        event["date"]="2026-11-21"
        event["zh"]["eventDate"]="2026-11-21"
        with self.assertRaises(ValueError): validate(event,index)
        event["slug"]="new"
        with self.assertRaises(ValueError): validate(event,index)
