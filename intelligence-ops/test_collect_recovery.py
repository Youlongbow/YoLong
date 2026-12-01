import sqlite3,unittest
from collect import recover_failed
class RecoveryTest(unittest.TestCase):
    def test_twenty_injected_failures(self):
        db=sqlite3.connect(":memory:")
        db.executescript("CREATE TABLE scans(run TEXT,group_id TEXT,started TEXT,ended TEXT,count INTEGER,error TEXT,PRIMARY KEY(run,group_id)); CREATE TABLE candidates(id TEXT PRIMARY KEY,title TEXT,url TEXT,reported TEXT,source TEXT,discovered TEXT,status TEXT); CREATE TABLE candidate_groups(id TEXT,group_id TEXT,PRIMARY KEY(id,group_id));")
        groups={str(i):"query" for i in range(20)}
        db.executemany("INSERT INTO scans VALUES(?,?,?,?,?,?)",[("run",k,"a","b",0,"injected timeout") for k in groups])
        def collector(item):
            k,_=item
            return k,"a","b",[("title","https://example.org/"+k,"date","source")],None
        self.assertEqual(recover_failed(db,"run",groups,collector),(20,20))
        self.assertEqual(db.execute("SELECT count(*) FROM candidates").fetchone()[0],20)
        self.assertEqual(recover_failed(db,"run",groups,collector),(0,0))
        self.assertEqual(db.execute("SELECT count(*) FROM candidates").fetchone()[0],20)
