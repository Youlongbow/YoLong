"""Explicit source intake; retrieval does not certify factual accuracy."""
import argparse
import sqlite3
from pathlib import Path
import evidence
import source_fetch
def main():
    p=argparse.ArgumentParser()
    p.add_argument("candidate")
    p.add_argument("url")
    p.add_argument("--approved-host",required=True)
    a=p.parse_args()
    record=source_fetch.fetch(a.url,{a.approved_host})
    with sqlite3.connect(Path(__file__).with_name("ledger.sqlite")) as db:
        evidence.initialize(db)
        print(evidence.store(db,a.candidate,record))
if __name__=="__main__": main()
