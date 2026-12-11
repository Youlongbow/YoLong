import sqlite3,unittest
from durable_index import export,restore,encode_index,decode_index
class DurableTests(unittest.TestCase):
    def test_large_index_compression_roundtrip(self):
        a=sqlite3.connect(":memory:")
        a.execute("CREATE TABLE candidates(id TEXT PRIMARY KEY,title TEXT,url TEXT,reported TEXT,source TEXT,discovered TEXT,status TEXT)")
        values=[(str(i),"Complete report on mining and security impacts "+str(i),"https://news.example.org/article/"+str(i),
                 "2026-12-11","Original outlet","2026-12-11","DISCOVERED") for i in range(3000)]
        a.executemany("INSERT INTO candidates VALUES(?,?,?,?,?,?,?)",values)
        data=export(a)
        packed=encode_index(data,plain_limit=100)
        self.assertEqual(__import__('json').loads(packed)['version'],2)
        self.assertLess(len(packed),len(__import__('json').dumps(data).encode()))
        unpacked=decode_index(packed)
        self.assertEqual(unpacked,data)
        b=sqlite3.connect(":memory:")
        restore(b,unpacked)
        self.assertEqual(b.execute("SELECT count(*) FROM candidates").fetchone()[0],3000)
        altered=bytearray(packed)
        altered[-10]=ord('A') if altered[-10]!=ord('A') else ord('B')
        with self.assertRaises((ValueError,KeyError,TypeError,__import__('gzip').BadGzipFile,__import__('binascii').Error)):
            decode_index(bytes(altered))

    def test_roundtrip(self):
        a=sqlite3.connect(":memory:")
        a.execute("CREATE TABLE candidates(id TEXT PRIMARY KEY,title TEXT,url TEXT,reported TEXT,source TEXT,discovered TEXT,status TEXT)")
        a.execute("INSERT INTO candidates VALUES('a','title','https://example.org/news','date','source','date','REVIEWED')")
        a.execute("INSERT INTO candidates VALUES('b','title','https://example.org/news?secret=x','date','source','date','DISCOVERED')")
        a.execute("INSERT INTO candidates VALUES('c','Google candidate','https://news.google.com/rss/articles/opaque?oc=5','date','source','date','DISCOVERED')")
        a.execute("CREATE TABLE ai_budget(day TEXT PRIMARY KEY,requests INTEGER NOT NULL)")
        a.execute("INSERT INTO ai_budget VALUES('2026-12-01',4)")
        a.execute("CREATE TABLE source_evidence(payload TEXT)")
        a.execute("INSERT INTO source_evidence VALUES('private article')")
        data=export(a)
        self.assertEqual(len(data["candidates"]),2)
        self.assertNotIn("private article",str(data))
        b=sqlite3.connect(":memory:")
        restore(b,data)
        self.assertEqual(b.execute("SELECT status FROM candidates").fetchone()[0],"DISCOVERED")
        self.assertEqual(b.execute("SELECT requests FROM ai_budget").fetchone()[0],4)
        restore(b,data)
        self.assertEqual(b.execute("SELECT count(*) FROM candidates").fetchone()[0],2)
