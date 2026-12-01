"""Conservative title-based cross-channel candidate matching; no automatic deletion."""
import json,sqlite3,re,unicodedata
from pathlib import Path
from email.utils import parsedate_to_datetime
ROOT=Path(__file__).resolve().parent
def normalize(title,source):
    title=unicodedata.normalize("NFKC",title).casefold()
    suffix=" - "+source.casefold()
    if source and title.endswith(suffix): title=title[:-len(suffix)]
    return " ".join(re.findall(r"\w+",title))
def main():
    db=sqlite3.connect(ROOT/"ledger.sqlite")
    db.execute("CREATE TABLE IF NOT EXISTS candidate_matches(left_id TEXT,right_id TEXT,method TEXT,PRIMARY KEY(left_id,right_id))")
    groups={}
    for ident,title,source,reported in db.execute("SELECT id,title,source,reported FROM candidates"):
        try: date=parsedate_to_datetime(reported).date().isoformat()
        except (ValueError,TypeError,OverflowError): continue
        key=normalize(title,source)
        if len(key.split())<5: continue
        groups.setdefault((key,date),[]).append(ident)
    count=0
    with db:
        for ids in groups.values():
            ids=sorted(set(ids))
            for ident in ids[1:]:
                db.execute("INSERT OR IGNORE INTO candidate_matches VALUES(?,?,?)",(ids[0],ident,"exact-normalized-title-date"))
                count+=1
    report={"suggested_matches":count,"deleted":0,"scope":"candidate similarity, not confirmed event identity"}
    (ROOT/"candidate-matches.json").write_text(json.dumps(report))
    print(json.dumps(report))
if __name__=="__main__": main()
