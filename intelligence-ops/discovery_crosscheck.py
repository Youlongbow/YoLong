"""Measure independent direct discovery overlap by exact URL, not event recall."""
import json,sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def main():
    db=sqlite3.connect(ROOT/"ledger.sqlite")
    rows=db.execute("SELECT c.url,g.group_id FROM candidates c JOIN candidate_groups g ON c.id=g.id").fetchall()
    groups={}
    for url,group in rows:
        groups.setdefault(url,set()).add(group)
    direct={u for u,g in groups.items() if any(x.startswith("DIRECT-") for x in g)}
    search={u for u,g in groups.items() if any(not x.startswith("DIRECT-") for x in g)}
    only=sorted(direct-search)
    report={"scope":"exact URL overlap across stored ledger; not event recall","direct_candidates":len(direct),"shared_urls":len(direct&search),"direct_only":len(only),"direct_only_urls":only}
    (ROOT/"discovery-crosscheck.json").write_text(json.dumps(report,indent=2))
    print(json.dumps({k:v for k,v in report.items() if k!="direct_only_urls"}))
if __name__=="__main__": main()
