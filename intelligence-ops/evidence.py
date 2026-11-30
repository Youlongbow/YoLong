"""Evidence intake. Discovery links are not original-source evidence."""
import hashlib
import json
import ipaddress
from urllib.parse import urlsplit
from datetime import date

def validate(record):
    for key in ("url","publisher","title","reported_date","excerpt","retrieved_at"):
        if not isinstance(record.get(key),str) or not record[key].strip():
            raise ValueError("Missing "+key)
    u=urlsplit(record["url"])
    if u.scheme!="https" or not u.hostname or u.username or u.password:
        raise ValueError("Original HTTPS URL required")
    host=u.hostname.lower().rstrip(".")
    if host in ("news.google.com","localhost") or host.endswith((".local",".internal")):
        raise ValueError("Discovery or internal URL")
    try:
        ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        raise ValueError("IP literal not accepted")
    date.fromisoformat(record["reported_date"])
    if len(record["excerpt"].strip())<100:
        raise ValueError("Insufficient source excerpt")
    return hashlib.sha256(json.dumps(record,sort_keys=True,ensure_ascii=False).encode()).hexdigest()

def initialize(db):
    db.execute("""CREATE TABLE IF NOT EXISTS evidence(id TEXT PRIMARY KEY,candidate_id TEXT NOT NULL,payload TEXT NOT NULL)""")
def store(db,candidate_id,record):
    ident=validate(record)
    with db:
        if not db.execute("SELECT 1 FROM candidates WHERE id=?",(candidate_id,)).fetchone():
            raise ValueError("Unknown candidate")
        db.execute("INSERT OR IGNORE INTO evidence VALUES(?,?,?)",(ident,candidate_id,json.dumps(record,ensure_ascii=False)))
    return ident
