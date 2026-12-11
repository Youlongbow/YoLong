"""Public-safe durable index. No article bodies, drafts, tokens or error payloads."""
import json,sqlite3,hashlib,sys,gzip,base64
from pathlib import Path
from urllib.parse import urlsplit,parse_qsl
ROOT=Path(__file__).resolve().parent
def export(db):
    rows=[]
    for ident,title,url,reported,source,discovered,status in db.execute("SELECT id,title,url,reported,source,discovered,status FROM candidates ORDER BY id"):
        u=urlsplit(url)
        if u.scheme!="https" or not u.hostname or u.username or u.password or u.fragment: continue
        allowed={'oc','id','p','article','story','date','page','lang'}
        if any(k.lower() not in allowed and not k.lower().startswith('utm_') for k,v in parse_qsl(u.query)):continue
        rows.append([ident,title[:500],url,reported,source[:200],discovered,status])
    budget=[]
    if db.execute("SELECT 1 FROM sqlite_master WHERE name='ai_budget'").fetchone():
        budget=db.execute("SELECT day,requests FROM ai_budget ORDER BY day").fetchall()
    return {"version":1,"candidates":rows,"ai_budget":budget}
def restore(db,data):
    if data.get("version")!=1: raise ValueError("Unsupported index version")
    with db:
        db.execute("CREATE TABLE IF NOT EXISTS candidates(id TEXT PRIMARY KEY,title TEXT,url TEXT,reported TEXT,source TEXT,discovered TEXT,status TEXT)")
        db.execute("CREATE TABLE IF NOT EXISTS ai_budget(day TEXT PRIMARY KEY,requests INTEGER NOT NULL)")
        for row in data["candidates"]:
            # Reviewed drafts are deliberately not persisted; restore candidates for reprocessing.
            db.execute("INSERT OR IGNORE INTO candidates VALUES(?,?,?,?,?,?,?)",(*row[:6],"DISCOVERED"))
        for day,count in data["ai_budget"]:
            db.execute("INSERT INTO ai_budget VALUES(?,?) ON CONFLICT(day) DO UPDATE SET requests=max(requests,excluded.requests)",(day,count))
def encode_index(data,plain_limit=9500000):
    """Persist every candidate in a deterministic compressed envelope when needed.

    v1 stays readable for small indexes; v2 stores the exact original v1 JSON
    inside gzip+base64 with a checksum, preserving all IDs, URLs, titles and dates.
    """
    raw=json.dumps(data,ensure_ascii=False,separators=(",",":")).encode()
    if len(raw)<=plain_limit:return raw
    blob=gzip.compress(raw,compresslevel=9,mtime=0)
    envelope={"version":2,"compression":"gzip-base64","uncompressedBytes":len(raw),
              "candidateCount":len(data["candidates"]),"sha256":hashlib.sha256(raw).hexdigest(),
              "payload":base64.b64encode(blob).decode("ascii")}
    compact=json.dumps(envelope,separators=(",",":")).encode()
    if len(compact)>10000000:raise ValueError("Compressed index exceeds 10 MB limit")
    return compact

def decode_index(raw):
    """Read both legacy plain JSON and exact compressed v2 envelopes."""
    encoded=json.loads(raw)
    if encoded.get("version")==1:return encoded
    if encoded.get("version")!=2 or encoded.get("compression")!="gzip-base64":
        raise ValueError("Unknown durable index representation")
    size=encoded.get("uncompressedBytes")
    if not isinstance(size,int) or not 0<size<100000000:
        raise ValueError("Invalid compressed index size")
    restored=gzip.decompress(base64.b64decode(encoded["payload"],validate=True))
    if len(restored)!=size or hashlib.sha256(restored).hexdigest()!=encoded["sha256"]:
        raise ValueError("Compressed index checksum mismatch")
    data=json.loads(restored)
    if data.get("version")!=1 or len(data.get("candidates",[]))!=encoded["candidateCount"]:
        raise ValueError("Compressed index candidate count mismatch")
    return data

def main():
    mode,path=sys.argv[1:]
    p=Path(path)
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        if mode=="export":
            raw=encode_index(export(db))
            p.write_bytes(raw)
            p.with_suffix(".sha256").write_text(hashlib.sha256(raw).hexdigest())
        elif mode=="restore":
            raw=p.read_bytes()
            if hashlib.sha256(raw).hexdigest()!=p.with_suffix(".sha256").read_text().strip(): raise ValueError("Index checksum mismatch")
            restore(db,decode_index(raw))
        else: raise ValueError("Unknown mode")
if __name__=="__main__": main()
