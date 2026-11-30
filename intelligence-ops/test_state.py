import sqlite3
import unittest
import state
class StateTest(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(":memory:")
        self.db.execute("CREATE TABLE candidates(id TEXT PRIMARY KEY,status TEXT)")
        self.db.execute("INSERT INTO candidates VALUES('a','DISCOVERED')")
        state.initialize(self.db)
    def test_lease_and_advance(self):
        ident,token=state.claim(self.db,"DISCOVERED")
        self.assertIsNone(state.claim(self.db,"DISCOVERED"))
        with self.assertRaises(RuntimeError):
            state.advance(self.db,ident,"wrong","DISCOVERED","source")
        state.advance(self.db,ident,token,"DISCOVERED","source")
        self.assertEqual(self.db.execute("SELECT stage FROM jobs").fetchone()[0],"VERIFIED")
    def test_failure_preserves_stage(self):
        ident,token=state.claim(self.db,"DISCOVERED")
        state.fail(self.db,ident,token,"timeout")
        self.assertIsNone(state.claim(self.db,"DISCOVERED"))
        self.assertEqual(self.db.execute("SELECT stage,error FROM jobs").fetchone(),("DISCOVERED","timeout"))
if __name__=="__main__": unittest.main()
