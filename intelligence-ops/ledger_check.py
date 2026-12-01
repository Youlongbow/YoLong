"""Verify local ledger backup and restore without changing the live ledger."""
import json,sqlite3,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def main():
    db=sqlite3.connect(ROOT/"ledger.sqlite")
    tables=("candidates","candidate_groups","scans","jobs")
    counts={t:db.execute("SELECT count(*) FROM "+t).fetchone()[0] for t in tables}
    with tempfile.TemporaryDirectory() as tmp:
        copy=sqlite3.connect(Path(tmp)/"restored.sqlite")
        db.backup(copy)
        integrity=copy.execute("PRAGMA integrity_check").fetchone()[0]
        restored={t:copy.execute("SELECT count(*) FROM "+t).fetchone()[0] for t in tables}
        copy.close()
    result={"integrity":integrity,"original":counts,"restored":restored,"passed":integrity=="ok" and counts==restored,"scope":"local SQLite backup restore only"}
    (ROOT/"ledger-check.json").write_text(json.dumps(result))
    print(json.dumps(result))
    if not result["passed"]: raise SystemExit(1)
if __name__=="__main__": main()
