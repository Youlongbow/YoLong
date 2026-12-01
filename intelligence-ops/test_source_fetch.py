import unittest
from unittest.mock import patch
from io import BytesIO
from email.message import Message
import source_fetch
from source_fetch import Article,fetch
class SourceTest(unittest.TestCase):
    def test_parser(self):
        p=Article()
        p.feed('<meta property="og:title" content="Example"><p>First paragraph.</p><p>Second paragraph.</p>')
        self.assertEqual(p.meta["og:title"],"Example")
        self.assertEqual(p.parts,["First paragraph.","Second paragraph."])
    def test_large_page_streaming(self):
        class Response(BytesIO):
            def __init__(self, raw):
                super().__init__(raw)
                self.headers=Message()
                self.headers["Content-Type"]="text/html; charset=utf-8"
        class Opener:
            def open(self, request, timeout):
                html=('<meta property="og:title" content="Large publisher page">'
                      '<meta property="article:published_time" content="2026-11-30T01:02:03Z">'
                      '<meta property="og:site_name" content="Publisher">'
                      + "<div>" + "x"*1_400_000 + "</div>"
                      + "<p>Updated Nov. 29, 2026. " + "Verified report paragraph. "*20 + "</p>")
                return Response(html.encode())
        with patch("source_fetch.socket.getaddrinfo",return_value=[(None,None,None,None,("8.8.8.8",443))]):
            with patch("source_fetch.urllib.request.build_opener",return_value=Opener()):
                row=source_fetch.fetch("https://example.org/report",{"example.org"})
        self.assertEqual(row["title"],"Large publisher page")
        self.assertEqual(row["reported_date"],"2026-11-30")
        self.assertEqual(row["updated_date"],"2026-11-29")
        self.assertIn("Verified report paragraph",row["excerpt"])
    def test_jsonld_article_date(self):
        p=Article()
        p.feed('<script type="application/ld+json">{"@graph":[{"@type":"WebSite","datePublished":"2020-01-01"},{"@type":"NewsArticle","datePublished":"2026-12-01T10:00:00Z","headline":"Report"}]}</script>')
        self.assertEqual(source_fetch.article_metadata(p.ld_documents)["datePublished"],"2026-12-01T10:00:00Z")
        self.assertEqual(p.parts,[])
    def test_ambiguous_jsonld(self):
        self.assertEqual(source_fetch.article_metadata([{"@type":"NewsArticle"},{"@type":"NewsArticle"}]),{})
    def test_explicit_published_time(self):
        p=Article()
        p.feed('<time class="entry-date published" datetime="2026-12-01T08:00:00Z">Dec 1</time><time class="updated" datetime="2026-12-02">Dec 2</time><time datetime="2020-01-01">Other</time>')
        self.assertEqual(p.published_times,["2026-12-01T08:00:00Z"])
    def test_unapproved(self):
        with self.assertRaises(ValueError): fetch("https://example.org/a",{"other.example"})
    def test_insecure(self):
        with self.assertRaises(ValueError): fetch("http://example.org/a",{"example.org"})
if __name__=="__main__": unittest.main()
