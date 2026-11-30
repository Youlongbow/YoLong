"""Durable candidate processing leases and auditable transitions."""
import sqlite3
import time
import uuid

STAGES=("DISCOVERED","VERIFIED","ANALYSED","REVIEWED","SUBMITTED","ARCHIVED","PUBLISHED")
def initialize(db):
    db.executescript("""
    CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, stage TEXT NOT NULL, lease TEXT, expires REAL, attempts INTEGER DEFAULT 0, next_at REAL DEFAULT 0, error TEXT, evidence TEXT);
    CREATE TABLE IF NOT EXISTS transitions(id TEXT, previous TEXT, current TEXT, at REAL, evidence TEXT);
    INSERT OR IGNORE INTO jobs(id,stage) SELECT id,'DISCOVERED' FROM candidates;
    """)
def claim(db,stage,ttl=300):
    if stage not in STAGES[:-1]: raise ValueError("Invalid stage")
    token=uuid.uuid4().hex
    now=time.time()
    with db:
        row=db.execute("""UPDATE jobs SET lease=?,expires=?,attempts=attempts+1 WHERE id=(SELECT id FROM jobs WHERE stage=? AND next_at<=? AND (lease IS NULL OR expires<=?) AND attempts<5 ORDER BY next_at,id LIMIT 1) RETURNING id""",(token,now+ttl,stage,now,now)).fetchone()
    return (row[0],token) if row else None
def advance(db,ident,token,stage,evidence):
    if not evidence or stage not in STAGES[:-1]: raise ValueError("Evidence and valid stage required")
    target=STAGES[STAGES.index(stage)+1]
    now=time.time()
    with db:
        n=db.execute("UPDATE jobs SET stage=?,lease=NULL,expires=NULL,attempts=0,next_at=0,error=NULL,evidence=? WHERE id=? AND lease=? AND stage=? AND expires>?",(target,evidence,ident,token,stage,now)).rowcount
        if n!=1: raise RuntimeError("Lease lost")
        db.execute("INSERT INTO transitions VALUES(?,?,?,?,?)",(ident,stage,target,now,evidence))
        db.execute("UPDATE candidates SET status=? WHERE id=?",(target,ident))
def fail(db,ident,token,error):
    with db:
        n=db.execute("UPDATE jobs SET error=?,next_at=?+min(3600,60*attempts),lease=NULL,expires=NULL WHERE id=? AND lease=? AND expires>?",(str(error)[:2000],time.time(),ident,token,time.time())).rowcount
        if n!=1: raise RuntimeError("Lease lost")
