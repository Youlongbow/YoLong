"""Suggest cross-publisher corroboration without asserting event identity."""
from urllib.parse import urlsplit
from email.utils import parsedate_to_datetime
from candidate_match import normalize
def suggest(db,ident,title,reported,url,approved,limit=2):
    try: day=parsedate_to_datetime(reported).date()
    except (ValueError,TypeError,OverflowError): return []
    key=normalize(title,"")
    tokens=set(key.split())
    if len(tokens)<5: return []
    host=urlsplit(url).hostname
    matches=[]
    for cid,u,t,s,d in db.execute("SELECT id,url,title,source,reported FROM candidates WHERE id!=?",(ident,)):
        other=urlsplit(u).hostname
        if other==host or other not in approved: continue
        try: delta=abs((parsedate_to_datetime(d).date()-day).days)
        except (ValueError,TypeError,OverflowError): continue
        if delta>2: continue
        words=set(normalize(t,s).split())
        similarity=len(tokens&words)/max(1,len(tokens|words))
        if similarity>=0.65: matches.append((similarity,cid,u))
    return [{"id":cid,"url":u,"similarity":score,"status":"unconfirmed"} for score,cid,u in sorted(matches,reverse=True)[:limit]]

def fetch_leads(leads,approved,feed_dates,fetcher=None):
    """Retrieve independent articles as comparison material, not confirmed same-event facts."""
    if fetcher is None:
        from source_fetch import fetch as fetcher
    from evidence import validate
    records=[]
    failures=[]
    for lead in leads[:2]:
        url=lead["url"]
        try:
            record=fetcher(url,approved,feed_dates.get(url))
            if record["url"]!=url: raise ValueError("URL mismatch")
            validate(record)
            records.append(record)
        except Exception as exc:
            failures.append({"id":lead["id"],"error":type(exc).__name__})
    return records,failures
