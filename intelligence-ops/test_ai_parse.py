import unittest
from ai import parse_model_json, extract_text

class AIParsingTest(unittest.TestCase):
    def test_plain(self):
        self.assertEqual(parse_model_json('{"ok":true}'),{"ok":True})
    def test_code_fence(self):
        self.assertEqual(parse_model_json('```json\n{"ok":true}\n```'),{"ok":True})
    def test_trailing_prose(self):
        self.assertEqual(parse_model_json('{"ok":true}\nAdditional notes here.'),{"ok":True})
    def test_responses_api_output(self):
        data={"output":[{"type":"reasoning","content":[]},{"type":"message","content":[{"type":"output_text","text":'{"ok":true}'}]}]}
        self.assertEqual(parse_model_json(extract_text(data)),{"ok":True})
    def test_chat_completion(self):
        data={"choices":[{"message":{"content":'{"ok":true}'}}]}
        self.assertEqual(parse_model_json(extract_text(data)),{"ok":True})
    def test_malformed(self):
        with self.assertRaises(ValueError):
            parse_model_json('{"ok":')
if __name__=="__main__":
    unittest.main()
