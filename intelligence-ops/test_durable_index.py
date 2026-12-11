import sqlite3,unittest
from durable_index import export,restore,encode_index,decode_index
class DurableTests(unittest.TestCase):
    def test_oversize_index_is_sharded_without_candidate_loss(self):
        import tempfile
        from pathlib import Path
        a=sqlite3.connect(":memory:")
        a.execute("CREATE TABLE candidates(id TEXT PRIMARY KEY,title TEXT,url TEXT,reported TEXT,source TEXT,discovered TEXT,status TEXT)")
        rows=[(str(i),"Long original title "+str(i)+"-"+"analysis " * 12,"https://news.example.org/unique-story/"+str(i)+"?oc=1",
               "2026-12-11","Local newspaper","2026-12-11","DISCOVERED") for i in range(7000)]
        a.executemany("INSERT INTO candidates VALUES(?,?,?,?,?,?,?)",rows)
        data=export(a)
        with tempfile.TemporaryDirectory() as directory:
            wrapped=encode_index(data,plain_limit=1,shard_dir=directory,part_size=1024,max_compact_bytes=100)
            manifest=__import__('json').loads(wrapped)
            self.assertEqual(manifest['version'],3)
            self.assertGreater(len(manifest['parts']),1)
            self.assertTrue(all(Path(directory,x['file']).exists() for x in manifest['parts']))
            self.assertEqual(decode_index(wrapped,shard_dir=directory),data)
            b=sqlite3.connect(":memory:")
            restore(b,decode_index(wrapped,shard_dir=directory))
            self.assertEqual(b.execute("SELECT count(*) FROM candidates").fetchone()[0],7000)
            first=Path(directory,manifest['parts'][0]['file'])
            first.write_text(first.read_text()[:-1]+'X')
            with self.assertRaises(ValueError):decode_index(wrapped,shard_dir=directory)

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
