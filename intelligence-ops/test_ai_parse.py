import unittest
from ai import parse_model_json

class AIParsingTest(unittest.TestCase):
    def test_plain(self):
        self.assertEqual(parse_model_json('{"ok":true}'),{"ok":True})
    def test_code_fence(self):
        self.assertEqual(parse_model_json('```json\n{"ok":true}\n```'),{"ok":True})
    def test_trailing_prose(self):
        self.assertEqual(parse_model_json('{"ok":true}\nAdditional notes here.'),{"ok":True})
    def test_malformed(self):
        with self.assertRaises(ValueError):
            parse_model_json('{"ok":')
if __name__=="__main__":
    unittest.main()
