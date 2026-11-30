"""Conservative local request ceiling; not a provider usage meter."""
import os
import sqlite3
from datetime import datetime,timezone
from pathlib import Path
def reserve():
    limit=int(os.environ.get("RAVEN_AI_DAILY_REQUEST_LIMIT","0"))
    if not 1<=limit<=100: raise RuntimeError("Explicit daily request limit (1-100) required")
    day=datetime.now(timezone.utc).date().isoformat()
    path=Path(__file__).with_name("ledger.sqlite")
    with sqlite3.connect(path,timeout=30) as db:
        db.execute("CREATE TABLE IF NOT EXISTS ai_budget(day TEXT PRIMARY KEY,requests INTEGER NOT NULL)")
        db.execute("BEGIN IMMEDIATE")
        db.execute("INSERT OR IGNORE INTO ai_budget VALUES(?,0)",(day,))
        count=db.execute("SELECT requests FROM ai_budget WHERE day=?",(day,)).fetchone()[0]
        if count>=limit: raise RuntimeError("Local daily AI request ceiling reached")
        db.execute("UPDATE ai_budget SET requests=requests+1 WHERE day=?",(day,))
        return count+1
