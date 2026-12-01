import unittest
from unittest.mock import patch
import batch_editor
class BatchTests(unittest.TestCase):
    def test_identity(self):
        self.assertEqual(batch_editor.unpack({"items":[{"id":"b","event":{}},{"id":"a","event":{}}]},["a","b"],"event"),{"a":{},"b":{}})
        for items in ([{"id":"a","event":{}}],[{"id":"a","event":{}},{"id":"a","event":{}}],[{"id":"a","event":{}},{"id":"c","event":{}}]):
            with self.assertRaises(ValueError): batch_editor.unpack({"items":items},["a","b"],"event")
    @patch("batch_editor.free_budget.remaining",return_value=1)
    @patch("batch_editor.ai.invoke")
    def test_reserve_audit(self,invoke,remaining):
        with self.assertRaises(batch_editor.free_budget.BudgetExhausted): batch_editor.process([{"id":"a"}])
        invoke.assert_not_called()
