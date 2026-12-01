"""72-hour candidate coverage and unresolved queue audit; independent of AI."""
import json,sqlite3
from datetime import datetime,timezone,timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent
def main():
    db=sqlite3.connect(ROOT/"ledger.sqlite")
    cutoff=datetime.now(timezone.utc)-timedelta(hours=72)
    approved=set(json.loads((ROOT/"publisher-hosts.json").read_text()))
    recent=[]; unknown=0
    for ident,title,url,reported,status in db.execute("SELECT id,title,url,reported,status FROM candidates"):
        try: date=parsedate_to_datetime(reported).astimezone(timezone.utc)
        except (ValueError,TypeError,OverflowError): unknown+=1; continue
        if date>=cutoff:
            recent.append({"id":ident,"title":title,"url":url,"status":status,"original":urlsplit(url).hostname in approved})
    pending=[r for r in recent if r["status"]=="DISCOVERED"]
    report={"window_hours":72,"recent_candidates":len(recent),"unknown_dates":unknown,"pending":len(pending),"pending_original":sum(r["original"] for r in pending),"event_recall":None,"pending_items":pending}
    (ROOT/"backcheck.json").write_text(json.dumps(report,ensure_ascii=False))
    print(json.dumps({k:v for k,v in report.items() if k!="pending_items"}))
if __name__=="__main__": main()
