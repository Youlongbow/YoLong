"""Explicitly approved local inbox handoff. Git commit/push remains a separate operation."""
import argparse
import json
import sqlite3
from pathlib import Path
from outbox import prepare
ROOT=Path(__file__).resolve().parent
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("slug")
    parser.add_argument("--approve",action="store_true")
    args=parser.parse_args()
    if not args.approve: raise SystemExit("Explicit approval required")
    import re
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",args.slug): raise SystemExit("Invalid slug")
    path=ROOT/"staging-outbox"/(args.slug+".json")
    event=json.loads(path.read_text())
    if event["slug"]!=args.slug: raise SystemExit("Slug mismatch")
    with sqlite3.connect(ROOT/"ledger.sqlite") as db:
        rows=db.execute("SELECT id FROM jobs WHERE stage='REVIEWED' AND evidence=?",(str(path),)).fetchall()
        if len(rows)!=1: raise SystemExit("Unique reviewed ledger entry required")
        draft=db.execute("SELECT payload FROM drafts WHERE id=?",(rows[0][0],)).fetchone()
        if not draft or json.loads(draft[0])!=event: raise SystemExit("Draft mismatch")
    target=ROOT.parent/"content"/"inbox"/path.name
    with target.open("x",encoding="utf-8") as f: f.write(path.read_text())
    print(json.dumps({"slug":args.slug,"local_inbox":str(target),"submitted":False}))
if __name__=="__main__": main()
