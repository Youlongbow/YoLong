import unittest
from source_fetch import Article,fetch
class SourceTest(unittest.TestCase):
    def test_parser(self):
        p=Article()
        p.feed('<meta property="og:title" content="Example"><p>First paragraph.</p><p>Second paragraph.</p>')
        self.assertEqual(p.meta["og:title"],"Example")
        self.assertEqual(p.parts,["First paragraph.","Second paragraph."])
    def test_unapproved(self):
        with self.assertRaises(ValueError): fetch("https://example.org/a",{"other.example"})
    def test_insecure(self):
        with self.assertRaises(ValueError): fetch("http://example.org/a",{"example.org"})
if __name__=="__main__": unittest.main()
